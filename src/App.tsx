import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { Home } from '@/pages/Home'
import { Matchups } from '@/pages/Matchups'
import { Standings } from '@/pages/Standings'
import { Drafts } from '@/pages/Drafts'
import { Members } from '@/pages/Members'
import { MemberDetail } from '@/pages/MemberDetail'
import { Transactions } from '@/pages/Transactions'
import { NotFound } from '@/pages/NotFound'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="matchups" element={<Matchups />} />
          <Route path="standings" element={<Standings />} />
          <Route path="drafts" element={<Drafts />} />
          <Route path="members" element={<Members />} />
          <Route path="members/:managerId" element={<MemberDetail />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
