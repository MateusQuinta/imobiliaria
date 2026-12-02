import { createContext, useContext } from 'react'
import { EMPTY_AGENCY } from '../lib/agency'

export const AgencyContext = createContext({ agency: EMPTY_AGENCY, loading: false, error: '' })
export function useAgency() { return useContext(AgencyContext) }
