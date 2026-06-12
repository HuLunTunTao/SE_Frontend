export type ApiCode = 200 | 400 | 401 | 403 | 404 | 409 | 429 | 500;

export type ApiResponse<T> = {
  code: ApiCode;
  message: string;
  data: T;
  request_id: string;
};

export type Pagination = {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
};

export type PagedList<T> = {
  list: T[];
  pagination: Pagination;
};

export type Result<T, E = Error> = [E, null] | [null, T];
