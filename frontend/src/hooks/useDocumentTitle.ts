import { useEffect } from 'react';

const APP = 'Playlister'

/** The title of the window, e.g. 'Stations – Playlister'; only the app's name until the page's title is known */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} – ${APP}` : APP
  }, [title])
}
