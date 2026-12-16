export interface ApiSuccess<T> {
  data: T
}

export interface ApiErrorBody {
  code: string
  message: string
  details?: unknown
}

export interface ApiError {
  error: ApiErrorBody
}
