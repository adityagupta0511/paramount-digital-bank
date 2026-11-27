const { env } = require("../../config/env");

// Cloudinary storage for production (Render's disk is wiped on every deploy).
// Every file is stored as type "authenticated": there is NO public URL. The server
// downloads it with a signed URL only after its own permission checks pass.
let sdk;
function client() {
  if (!sdk) {
    sdk = require("cloudinary").v2;
    sdk.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });
  }
  return sdk;
}

const publicId = (storedName, isPublic) =>
  `${env.cloudinary.folder}/${isPublic ? "public" : "private"}/${storedName}`;

module.exports = {
  name: "cloudinary",
  _setClient(c) { sdk = c; }, // used by tests only
  async save({ storedName, buffer, isPublic }) {
    const cl = client();
    await new Promise((resolve, reject) => {
      const stream = cl.uploader.upload_stream(
        {
          public_id: publicId(storedName, isPublic),
          resource_type: "raw", // PDFs and images are kept byte-for-byte
          type: "authenticated",
          overwrite: false,
          unique_filename: false,
        },
        (err, result) => (err ? reject(err) : resolve(result)),
      );
      stream.end(buffer);
    });
  },
  async read({ storedName, isPublic }) {
    const cl = client();
    const url = cl.url(publicId(storedName, isPublic), {
      resource_type: "raw",
      type: "authenticated",
      sign_url: true,
      secure: true,
    });
    const res = await fetch(url);
    if (!res.ok) {
      const e = new Error(`Cloudinary download failed (${res.status})`);
      e.code = "ENOENT";
      throw e;
    }
    return Buffer.from(await res.arrayBuffer());
  },
  async remove({ storedName, isPublic }) {
    const cl = client();
    await cl.uploader.destroy(publicId(storedName, isPublic), {
      resource_type: "raw",
      type: "authenticated",
      invalidate: true,
    });
  },
};
