import Axios from "axios";
import dayjs from "dayjs";

// Path the app is served at, the server sets it in <base href>
export const BASE_PATH = new URL(document.baseURI).pathname

export const axios = Axios.create({
  baseURL: new URL("api/v1/", document.baseURI).toString(),
})

export const DEFAULT_PAGE_SIZE = 50
export const DATAGRID_PAGE_SIZE_OPTIONS = [5, 25, 50, 100, 200, 500]
export const DATAGRID_MIN_DATE = dayjs("2025-01-01")
