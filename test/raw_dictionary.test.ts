import { describe, expect, it } from "vitest";
// The generated root entry is the one exported by the npm package.
import brotliDecPromise from "../index.js";

const brotliDec = await brotliDecPromise;
const encoder = new TextEncoder();
const fromBase64 = (value: string) => Uint8Array.from(atob(value), (byte) => byte.charCodeAt(0));

function repeatToLength(bytes: Uint8Array, length: number): Uint8Array {
  return Uint8Array.from({ length }, (_, i) => bytes[i % bytes.length]);
}

// Both C-encoded fixtures use a 1 KiB window and were generated with
// brotli 1.2.1 -q 9 (or -q 5 for shortDictionary) -w 10 -D dict --stdout payload.
// The original payloads and dictionaries are reconstructed below; no encoder
// or external downloads are needed during CI.
const largeDictionary = encoder.encode(
  Array.from(
    { length: 64 },
    (_, i) =>
      `line ${String(i).padStart(2, "0")}: dictionary content, ring buffer regression vector`.padEnd(63, ".") + "\n",
  ).join(""),
);
const shortDictionary = fromBase64(
  "RI4YjDn5KUTCGjHv1vOQ5K6VoFErKb50kVzLYjiaGshl/JcsJDAJ0lqqEdMnmofazSEpy9pjuqd5c0EsdtOFaw==",
);
const shortPayload = new Uint8Array(shortDictionary.length + 3072);
shortPayload.set(shortDictionary.subarray(0, 32));
shortPayload.set(shortDictionary.subarray(32), 32 + 3072);

const crossingDictionary = encoder.encode("zQ7?");
const fixtures = [
  {
    name: "dictionary larger than the window remains addressable after wrap",
    dictionary: largeDictionary,
    compressed: fromBase64("ofj/ByDBFo8VQOYeABxA7gFA+eUeAMg9AJB7ACD3AEDuAYDcAwC5BwByDwDkHgDIPQCQewAg9wBA7gGA3AMA"),
    expected: repeatToLength(largeDictionary, 65536),
  },
  {
    name: "small dictionary remains addressable after output wraps the window",
    dictionary: shortDictionary,
    compressed: fromBase64("ofhhACABUMU8lg4GUmPuAAB6Ag=="),
    expected: shortPayload,
  },
  {
    // RFC 9841 section 3.2 permits a copy from the prefix into decoded history.
    // https://www.rfc-editor.org/rfc/rfc9841#section-3.2
    // A handcrafted final compressed metablock (WBITS=10, MLEN=1025, no
    // literals, one distance-4 copy of length 1025) exercises that boundary,
    // including output wrapping around the ring. Regression: upstream #104.
    // Unlike the first two streams, this case is not accepted by the C 1.2.1
    // decoder; mbrotli 0.5.23 independently decodes it to the expected bytes.
    // https://github.com/dropbox/rust-brotli-decompressor/issues/104
    name: "one copy can cross from the dictionary into decoded output",
    dictionary: crossingDictionary,
    compressed: fromBase64("oQAgAAQBEIXFZDc="),
    expected: repeatToLength(crossingDictionary, 1025),
  },
];

type Stream = InstanceType<(typeof brotliDec)["DecompressStream"]>;

function decodeInChunks(
  stream: Stream,
  compressed: Uint8Array,
  expectedLength: number,
  inputChunkSize: number,
  outputChunkSize: number,
): Uint8Array {
  const output = new Uint8Array(expectedLength);
  let inputOffset = 0;
  let outputOffset = 0;

  try {
    for (;;) {
      const chunk = compressed.subarray(inputOffset, inputOffset + inputChunkSize);
      const result = stream.decompress(chunk, outputChunkSize);
      try {
        const bytes = result.buf;
        expect(result.input_offset).toBeLessThanOrEqual(chunk.length);
        expect(outputOffset + bytes.length).toBeLessThanOrEqual(expectedLength);
        inputOffset += result.input_offset;
        output.set(bytes, outputOffset);
        outputOffset += bytes.length;

        if (result.code === brotliDec.BrotliStreamResultCode.ResultSuccess) {
          expect(inputOffset).toBe(compressed.length);
          expect(outputOffset).toBe(expectedLength);
          expect(stream.total_out()).toBe(expectedLength);
          return output;
        }
        // A nonterminal call must consume input or produce output, otherwise
        // this loop would never finish. It cannot request data past EOF.
        expect(result.input_offset + bytes.length).toBeGreaterThan(0);
        if (result.code === brotliDec.BrotliStreamResultCode.NeedsMoreInput) {
          expect(inputOffset).toBeLessThan(compressed.length);
        } else {
          expect(result.code).toBe(brotliDec.BrotliStreamResultCode.NeedsMoreOutput);
        }
      } finally {
        result.free();
      }
    }
  } finally {
    stream.free();
  }
}

describe("raw custom dictionary regressions", () => {
  it("exports decoder error codes introduced by the updated dependency", () => {
    const codes = brotliDec.BrotliDecStreamErrCode;
    expect(codes.BROTLI_DECODER_ERROR_FORMAT_BLOCK_SWITCH).toBe(17);
    expect(codes.BROTLI_DECODER_ERROR_COMPOUND_DICTIONARY).toBe(18);
    expect(codes.BROTLI_DECODER_ERROR_FORMAT_DICTIONARY).toBe(12);
    expect(codes.BROTLI_DECODER_ERROR_FORMAT_PADDING_2).toBe(15);
  });

  it.each(fixtures)("one-shot: $name", ({ compressed, dictionary, expected }) => {
    expect(brotliDec.decompress(compressed, dictionary)).toEqual(expected);
    expect(brotliDec.brotli_dec(compressed, dictionary)).toEqual(expected);
  });

  it.each(fixtures)("streaming: $name", ({ compressed, dictionary, expected }) => {
    expect(decodeInChunks(new brotliDec.DecompressStream(dictionary), compressed, expected.length, 13, 257)).toEqual(
      expected,
    );
    expect(decodeInChunks(new brotliDec.BrotliDecStream(dictionary), compressed, expected.length, 1, 17)).toEqual(
      expected,
    );
  });

  it("continues to support ordinary streams without a dictionary", () => {
    const compressed = fromBase64("GxoAABypU587dC0k9ianQOgqjS32iUTcCA==");
    const expected = encoder.encode("Brotli brotli brotli brotli");
    for (const dictionary of [undefined, null, new Uint8Array(0)]) {
      expect(brotliDec.decompress(compressed, dictionary)).toEqual(expected);
      expect(decodeInChunks(new brotliDec.DecompressStream(dictionary), compressed, expected.length, 1, 17)).toEqual(
        expected,
      );
    }
  });
});
