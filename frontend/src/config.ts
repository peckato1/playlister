import Axios from "axios";

// Path the app is served at, the server sets it in <base href>
export const BASE_PATH = new URL(document.baseURI).pathname

export const axios = Axios.create({
  baseURL: new URL("api/v1/", document.baseURI).toString(),
})
