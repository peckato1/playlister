import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import SearchIcon from '@mui/icons-material/Search';
import { useApi } from '../../hooks/useApi';
import { SearchResult } from '../../model';

type Option =
  { kind: 'Interprets', id: number, name: string, interpret?: undefined, plays: number } |
  { kind: 'Tracks', id: number, name: string, interpret: string, plays: number }

function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(timeout)
  }, [value, ms])
  return debounced
}

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
}

/** Search for interprets and tracks; "/" focuses it, arrows and Enter pick a result */
export default function Search() {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [input, setInput] = useState('')
  const [open, setOpen] = useState(false)
  const query = useDebounced(input.trim(), 150)
  const result = useApi<SearchResult>('/search', { q: query, limit: 5 }, { enabled: query !== '', keepPrevious: true })

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target)) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const options: Option[] = query === '' || !result.data ? [] : [
    ...result.data.interprets.map(e => ({ kind: 'Interprets' as const, id: e.interpret.id, name: e.interpret.name, plays: e.plays })),
    ...result.data.tracks.map(e => ({
      kind: 'Tracks' as const, id: e.track.id, name: e.track.name, interpret: e.track.interpret.name, plays: e.plays,
    })),
  ]

  return (
    <Autocomplete<Option>
      sx={{ width: '100%', maxWidth: 380 }}
      options={options}
      value={null}
      inputValue={input}
      onInputChange={(_, value, reason) => reason !== 'reset' && setInput(value)}
      onChange={(_, option) => {
        if (!option) return
        setInput('')
        inputRef.current?.blur()
        navigate(option.kind === 'Interprets' ? `/interprets/${option.id}` : `/tracks/${option.id}`)
      }}
      open={open && input.trim() !== ''}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      filterOptions={x => x}  // filtered by the server
      groupBy={o => o.kind}
      getOptionLabel={o => o.name}
      getOptionKey={o => `${o.kind}-${o.id}`}
      isOptionEqualToValue={(a, b) => a.kind === b.kind && a.id === b.id}
      autoHighlight
      loading={result.isFetching && options.length === 0}
      noOptionsText={`Nothing found for “${input.trim()}”`}
      forcePopupIcon={false}
      renderOption={({ key, ...props }, o) => (
        <Box component="li" key={key} {...props} sx={{
          gap: 2, fontSize: 14,
          '&.MuiAutocomplete-option': { justifyContent: 'space-between' },
          // also on touch screens, where MUI hides it, the highlighted option is what Enter opens
          '&.MuiAutocomplete-option.Mui-focused': { bgcolor: 'primary.light' },
        }}>
          <span>
            {o.name}
            {o.interpret && <Box component="span" sx={{ color: 'text.secondary' }}> · {o.interpret}</Box>}
          </span>
          <Box component="span" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
            {o.plays.toLocaleString()} {o.plays === 1 ? 'play' : 'plays'}
          </Box>
        </Box>
      )}
      renderInput={params => (
        <TextField
          {...params}
          inputRef={inputRef}
          placeholder="Search interprets and tracks"
          size="small"
          slotProps={{
            htmlInput: { ...params.inputProps, 'aria-label': 'Search interprets and tracks' },
            input: {
              ...params.InputProps,
              startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>,
              endAdornment: input === '' && (
                <Box component="kbd" sx={{
                  fontFamily: 'inherit', fontSize: 12, px: 0.75, border: 1, borderColor: 'divider',
                  borderRadius: 1, color: 'text.secondary',
                }}>/</Box>
              ),
            },
          }}
          sx={{ '& .MuiOutlinedInput-root': { minHeight: 40, backgroundColor: '#F7F7F4' } }}
        />
      )}
    />
  )
}
