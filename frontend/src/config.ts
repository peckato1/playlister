import Axios from "axios";

// Path the app is served at, the server sets it in <base href>
export const BASE_PATH = new URL(document.baseURI).pathname

export const axios = Axios.create({
  baseURL: new URL("api/v1/", document.baseURI).toString(),
  // the server interrupts the queries of a request after PLAYLISTER_QUERY_TIMEOUT, 10 s by default; this is only in
  // case it does not answer at all
  timeout: 30_000,
})
