declare namespace Cloudflare {
  interface Env {
    REALTOR_EMAIL?: string;
    REALTOR_PHONE?: string;
    SECOND_REALTOR_PHONE?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
