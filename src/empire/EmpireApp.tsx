import { Route, Routes } from 'react-router-dom'
import { Home } from '@/empire/pages/Home'
import { Matchups } from '@/empire/pages/Matchups'
import { Standings } from '@/empire/pages/Standings'
import { Drafts } from '@/empire/pages/Drafts'
import { Members } from '@/empire/pages/Members'
import { MemberDetail } from '@/empire/pages/MemberDetail'
import { Transactions } from '@/empire/pages/Transactions'
import { NotFound } from '@/empire/pages/NotFound'
import './empire.css'

/**
 * The Empire section, mounted by ffu-web at `/empire/*` (its own chunk, so FFU pages never load
 * it). ffu-web's Layout supplies the header, tab title and focus handling; these routes are
 * relative to /empire. The wrapper swaps in the Empire accent (empire.css).
 */
export default function EmpireApp() {
  return (
    <div className="empire-league">
      <Routes>
        <Route index element={<Home />} />
        <Route path="matchups" element={<Matchups />} />
        <Route path="standings" element={<Standings />} />
        <Route path="drafts" element={<Drafts />} />
        <Route path="members" element={<Members />} />
        <Route path="members/:managerId" element={<MemberDetail />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  )
}
