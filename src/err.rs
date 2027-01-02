use brotli_decompressor::BrotliDecoderErrorCode;
use wasm_bindgen::prelude::*;

macro_rules! export_decoder_errors {
    ($($name:ident = $code:literal,)*) => {
        /// From [`brotli_decompressor::BrotliDecoderErrorCode`].
        /// NOTICE: All numbers are reversed to positive, required by wasm_bindgen.
        #[wasm_bindgen]
        #[allow(non_camel_case_types)]
        #[repr(isize)]
        pub enum BrotliDecStreamErrCode {
            $($name = $code,)*
        }

        // wasm-bindgen requires literal discriminants. Check that each still
        // matches the upstream enum, and use an exhaustive match to catch new
        // upstream variants at compile time.
        const _: () = {
            $(assert!($code == -(BrotliDecoderErrorCode::$name as isize));)*
        };
        const _: fn(BrotliDecoderErrorCode) = |code| match code {
            BrotliDecoderErrorCode::BROTLI_DECODER_NO_ERROR
            | BrotliDecoderErrorCode::BROTLI_DECODER_SUCCESS
            | BrotliDecoderErrorCode::BROTLI_DECODER_NEEDS_MORE_INPUT
            | BrotliDecoderErrorCode::BROTLI_DECODER_NEEDS_MORE_OUTPUT
            => (),
            $(BrotliDecoderErrorCode::$name => (),)*
        };
    };
}

export_decoder_errors! {
    // Errors caused by invalid input
    BROTLI_DECODER_ERROR_FORMAT_EXUBERANT_NIBBLE = 1,
    BROTLI_DECODER_ERROR_FORMAT_RESERVED = 2,
    BROTLI_DECODER_ERROR_FORMAT_EXUBERANT_META_NIBBLE = 3,
    BROTLI_DECODER_ERROR_FORMAT_SIMPLE_HUFFMAN_ALPHABET = 4,
    BROTLI_DECODER_ERROR_FORMAT_SIMPLE_HUFFMAN_SAME = 5,
    BROTLI_DECODER_ERROR_FORMAT_CL_SPACE = 6,
    BROTLI_DECODER_ERROR_FORMAT_HUFFMAN_SPACE = 7,
    BROTLI_DECODER_ERROR_FORMAT_CONTEXT_MAP_REPEAT = 8,
    BROTLI_DECODER_ERROR_FORMAT_BLOCK_LENGTH_1 = 9,
    BROTLI_DECODER_ERROR_FORMAT_BLOCK_LENGTH_2 = 10,
    BROTLI_DECODER_ERROR_FORMAT_TRANSFORM = 11,
    BROTLI_DECODER_ERROR_FORMAT_DICTIONARY = 12,
    BROTLI_DECODER_ERROR_FORMAT_WINDOW_BITS = 13,
    BROTLI_DECODER_ERROR_FORMAT_PADDING_1 = 14,
    BROTLI_DECODER_ERROR_FORMAT_PADDING_2 = 15,
    BROTLI_DECODER_ERROR_FORMAT_DISTANCE = 16,
    BROTLI_DECODER_ERROR_FORMAT_BLOCK_SWITCH = 17,
    BROTLI_DECODER_ERROR_COMPOUND_DICTIONARY = 18,
    BROTLI_DECODER_ERROR_DICTIONARY_NOT_SET = 19,
    BROTLI_DECODER_ERROR_INVALID_ARGUMENTS = 20,
    // Memory allocation problems
    BROTLI_DECODER_ERROR_ALLOC_CONTEXT_MODES = 21,
    // Literal = insert and distance trees together
    BROTLI_DECODER_ERROR_ALLOC_TREE_GROUPS = 22,
    // -23..-24 codes are reserved for distinct tree groups
    BROTLI_DECODER_ERROR_ALLOC_CONTEXT_MAP = 25,
    BROTLI_DECODER_ERROR_ALLOC_RING_BUFFER_1 = 26,
    BROTLI_DECODER_ERROR_ALLOC_RING_BUFFER_2 = 27,
    // -28..-29 codes are reserved for dynamic ring-buffer allocation
    BROTLI_DECODER_ERROR_ALLOC_BLOCK_TYPE_TREES = 30,
    // "Impossible" states
    BROTLI_DECODER_ERROR_UNREACHABLE = 31,
}
