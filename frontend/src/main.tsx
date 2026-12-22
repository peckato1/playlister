import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import App from './App.tsx'
import Localized from './Localized.tsx'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { shouldRetry } from './hooks/useApi'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
        staleTime: 60 * 1000,
        retry: shouldRetry,
    }
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Localized>
      <QueryClientProvider client={queryClient}>
        <App />
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </Localized>
  </StrictMode>,
)
