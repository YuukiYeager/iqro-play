/* ==========================================================================
   Minimal Zero-Dependency Store-Mode ZIP Packager (PKZIP, method 0)
   Works in browsers (window.IqroZip) and Node (module.exports).
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.IqroZip = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const CRC_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    CRC_TABLE[i] = c >>> 0;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function encodeUtf8(str) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(str);
    }
    return new Uint8Array(Buffer.from(str, "utf8"));
  }

  function concatUint8(chunks) {
    const total = chunks.reduce((sum, arr) => sum + arr.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (let i = 0; i < chunks.length; i += 1) {
      out.set(chunks[i], offset);
      offset += chunks[i].length;
    }
    return out;
  }

  function createZipBytes(entries) {
    const localParts = [];
    const centralParts = [];
    let localOffset = 0;

    for (let i = 0; i < entries.length; i += 1) {
      const nameBytes = encodeUtf8(entries[i].name.replace(/\\/g, "/"));
      const data =
        entries[i].data instanceof Uint8Array
          ? entries[i].data
          : new Uint8Array(entries[i].data);
      const crc = crc32(data);
      const size = data.length >>> 0;

      // Local File Header (30 bytes + name)
      const localHeader = new Uint8Array(30);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true); // signature
      lv.setUint16(4, 20, true); // version needed (2.0)
      lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lv.setUint16(8, 0, true); // method: store (0)
      lv.setUint16(10, 0, true); // mod time
      lv.setUint16(12, 0x5421, true); // mod date
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true); // extra len

      localParts.push(localHeader, nameBytes, data);

      // Central Directory Header (46 bytes + name)
      const centralHeader = new Uint8Array(46);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true); // signature
      cv.setUint16(4, 20, true); // version made by
      cv.setUint16(6, 20, true); // version needed
      cv.setUint16(8, 0x0800, true); // UTF-8 flag
      cv.setUint16(10, 0, true); // method: store
      cv.setUint16(12, 0, true); // mod time
      cv.setUint16(14, 0x5421, true); // mod date
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true); // extra len
      cv.setUint16(32, 0, true); // comment len
      cv.setUint16(34, 0, true); // disk start
      cv.setUint16(36, 0, true); // internal attrs
      cv.setUint32(38, 0, true); // external attrs
      cv.setUint32(42, localOffset >>> 0, true);

      centralParts.push(centralHeader, nameBytes);
      localOffset += localHeader.length + nameBytes.length + data.length;
    }

    const centralBytes = concatUint8(centralParts);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true); // EOCD signature
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralBytes.length >>> 0, true);
    ev.setUint32(16, localOffset >>> 0, true);
    ev.setUint16(20, 0, true);

    return concatUint8([...localParts, centralBytes, eocd]);
  }

  function createZipBlob(entries) {
    return new Blob([createZipBytes(entries)], { type: "application/zip" });
  }

  return { createZipBytes, createZipBlob };
});
