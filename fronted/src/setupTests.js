import "@testing-library/jest-dom";
import { TextDecoder, TextEncoder } from "util";
import { webcrypto } from "crypto";
if (!global.TextEncoder) global.TextEncoder = TextEncoder;
if (!global.TextDecoder) global.TextDecoder = TextDecoder;
if (!global.crypto)
  Object.defineProperty(global, "crypto", {
    value: webcrypto,
    configurable: true,
  });
