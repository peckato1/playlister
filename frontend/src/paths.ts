import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';

/*
 * Paths of the pages of stations, interprets and tracks: the id, which decides the page, and a slug of the name
 * after it, only for the reader. Two interprets with the same slug, e.g. 'Klára' and 'Klara', differ in the id.
 */

// letters which are not a base letter with marks, so that removing the marks leaves them as they are
const LETTERS: Record<string, string> = { ł: 'l', ø: 'o', đ: 'd', ð: 'd', ß: 'ss', æ: 'ae', œ: 'oe', þ: 'th', ı: 'i' }
const MAX_SLUG = 60

/** The names in lowercase ASCII words joined by dashes, of whole words up to about 60 characters, e.g.
 * 'Hana Zagorová' → 'hana-zagorova'; empty when there is no such word in them */
export function slugify(...names: string[]): string {
  const words = names.join(' ')
    .normalize('NFKD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/[łøđðßæœþı]/g, c => LETTERS[c])
    .replace(/['’`]/g, '')  // I'd → id
    .split(/[^a-z0-9]+/).filter(Boolean)
  let slug = ''
  for (const word of words) {
    const longer = slug ? `${slug}-${word}` : word
    if (longer.length > MAX_SLUG) break
    slug = longer
  }
  return slug || (words[0] ?? '').slice(0, MAX_SLUG)
}

function path(kind: string, id: number, slug: string) {
  return slug ? `/${kind}/${id}/${slug}` : `/${kind}/${id}`
}

export function stationPath(station: { id: number, name: string }) {
  return path('stations', station.id, slugify(station.name))
}

export function interpretPath(interpret: { id: number, name: string }) {
  return path('interprets', interpret.id, slugify(interpret.name))
}

/** With the interpret in the slug, when known: a shared link tells what it is */
export function trackPath(track: { id: number, name: string, interpret?: { name: string } }) {
  return path('tracks', track.id, track.interpret ? slugify(track.interpret.name, track.name) : slugify(track.name))
}

/**
 * Replaces the path in the address by the page's own, keeping the query and the hash, when they differ: a link of the
 * id only, with a former name or of a former tab. Nothing until the path is known.
 */
export function useCanonicalPath(path: string | undefined) {
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    if (path !== undefined && location.pathname !== path) {
      navigate({ pathname: path, search: location.search, hash: location.hash }, { replace: true })
    }
  }, [path, location.pathname, location.search, location.hash, navigate])
}
