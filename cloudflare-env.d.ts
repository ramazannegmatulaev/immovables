declare namespace Cloudflare {
  interface Env {
    REALTOR_EMAIL?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
