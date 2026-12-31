export interface SslInfo {
  usesHttps: boolean;
  sslValid: boolean | null;
  sslIssuer: string | null;
  sslExpiresAt: string | null;
  sslDaysLeft: number | null;
  sslError: string | null;
}

export interface UptimeResult {
  domain: string;
  isUp: boolean;
  statusCode: number | null;
  responseTimeMs: number;
  errorMessage: string | null;
  checkedAt: string;
  ssl: SslInfo;
}

export interface CheckRow {
  id: string;
  domain: string;
  is_up: boolean;
  status_code: number | null;
  response_time_ms: number | null;
  error_message: string | null;
  checked_at: string;
  uses_https: boolean | null;
  ssl_valid: boolean | null;
  ssl_issuer: string | null;
  ssl_expires_at: string | null;
  ssl_days_left: number | null;
}
