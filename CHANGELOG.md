# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Support raw (LZ77) custom dictionaries: optional second argument of `brotli_dec` / `decompress`,
  optional first argument of the `BrotliDecStream` / `DecompressStream` constructor. Decompresses
  streams encoded against the same dictionary, e.g. by the brotli CLI's `-D FILE`. Existing
  call shapes are unaffected.
- Export the decoder error codes for invalid block switches and compound dictionary references.

### Changed

- Update `brotli-decompressor` to 6.4.3. Raw dictionaries remain usable after the decoding
  window wraps, and copy commands can span the dictionary and decoded output. Nonzero padding
  bits after the final metablock now correctly fail with `BROTLI_DECODER_ERROR_FORMAT_PADDING_2`.
  The dependency update adds about 16 KB (raw) and 6.8 KB (gzip) to the WASM binary compared
  with the 5.0.3 build of the same source.

## [2.3.2] - 2026-03-14

### Fixed

- Avoid concurrent init, which causes corrupt state (#12)

### Changed

- Minify JS code

## [2.3.1] - 2026-01-13

[unreleased]: https://github.com/ustclug-dev/brotli-dec-wasm/compare/v2.3.2...HEAD
[2.3.2]: https://github.com/ustclug-dev/brotli-dec-wasm/releases/tag/v2.3.2
[2.3.1]: https://github.com/ustclug-dev/brotli-dec-wasm/releases/tag/v2.3.1
