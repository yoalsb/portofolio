import { useContext } from 'react'
import { PortfolioContext } from '../context/portfolioStore'

export function usePortfolio() {
  const ctx = useContext(PortfolioContext)
  if (!ctx) throw new Error('usePortfolio must be used within PortfolioProvider')
  return ctx
}
