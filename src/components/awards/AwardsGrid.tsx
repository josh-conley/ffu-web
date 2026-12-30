import type { Tier } from '@/config'
import { nameForYear } from '@/config'
import type { LineupAward, MatchupRecord, SeasonAwardsResult, TeamGameRecord } from '@/selectors'
import { LeagueBadge } from '../LeagueBadge'
import { TeamLink } from '../TeamLink'
import { formatPoints } from '../format'
import { AwardCard } from './AwardCard'

const teamName = (memberId: string, year: string) => nameForYear(memberId, year) ?? memberId

function TeamAward({
  label,
  memberId,
  year,
  value,
  suffix,
  tier,
  detail,
}: {
  label: string
  memberId: string
  year: string
  value: string
  suffix?: string
  tier: Tier
  detail: string
}) {
  return (
    <AwardCard label={label}>
      <TeamLink ffuId={memberId} logoSize={28} className="gap-2">
        <span className="font-bold leading-tight">{teamName(memberId, year)}</span>
      </TeamLink>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-mono text-2xl font-bold tabular-nums">{value}</span>
        {suffix !== undefined && <span className="text-xs font-semibold uppercase tracking-wide text-muted">{suffix}</span>}
        <LeagueBadge tier={tier} />
      </div>
      <p className="text-xs text-muted">{detail}</p>
    </AwardCard>
  )
}

function GameAward({ label, record, year }: { label: string; record: TeamGameRecord; year: string }) {
  return (
    <AwardCard label={label}>
      <TeamLink ffuId={record.memberId} logoSize={28} className="gap-2">
        <span className="font-bold leading-tight">{teamName(record.memberId, year)}</span>
      </TeamLink>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-mono text-2xl font-bold tabular-nums">{formatPoints(record.score)}</span>
        <LeagueBadge tier={record.tier} />
      </div>
      <p className="text-xs text-muted">
        vs {teamName(record.opponentId, year)} ({formatPoints(record.opponentScore)}) · Week {record.week}
      </p>
    </AwardCard>
  )
}

function MatchupAward({ label, record, year }: { label: string; record: MatchupRecord; year: string }) {
  const result = record.winnerId === null ? 'Tied' : `Won by ${formatPoints(record.margin)}`
  return (
    <AwardCard label={label}>
      <div className="space-y-1">
        {record.teams.map((team) => (
          <div key={team.memberId} className="flex items-center justify-between gap-2 text-sm">
            <TeamLink ffuId={team.memberId} logoSize={20} tight className="gap-1.5">
              <span className={team.memberId === record.winnerId ? 'font-semibold' : ''}>{teamName(team.memberId, year)}</span>
            </TeamLink>
            <span className="shrink-0 font-mono tabular-nums">{formatPoints(team.score)}</span>
          </div>
        ))}
      </div>
      <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
        {result} · Week {record.week} <LeagueBadge tier={record.tiers[0]} />
      </p>
    </AwardCard>
  )
}

function LineupAwardCard({ label, award, year }: { label: string; award: LineupAward; year: string }) {
  return (
    <AwardCard label={label}>
      <TeamLink ffuId={award.memberId} logoSize={28} className="gap-2">
        <span className="font-bold leading-tight">{teamName(award.memberId, year)}</span>
      </TeamLink>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-mono text-2xl font-bold tabular-nums">{(award.efficiency * 100).toFixed(1)}%</span>
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">efficiency</span>
        <LeagueBadge tier={award.tier} />
      </div>
      <p className="text-xs text-muted">
        {formatPoints(award.lostPerGame)} pts left on the bench per game · {award.weeks} weeks
      </p>
    </AwardCard>
  )
}

function CupAward({ winner, year }: { winner: NonNullable<SeasonAwardsResult['cupChampion']>; year: string }) {
  return (
    <AwardCard label="FFU Cup Champion">
      <TeamLink ffuId={winner.memberId} logoSize={28} className="gap-2">
        <span className="font-bold leading-tight">{teamName(winner.memberId, year)}</span>
      </TeamLink>
      <div>
        <LeagueBadge tier={winner.tier} />
      </div>
      <p className="text-xs text-muted">Winner of the cross-league knockout</p>
    </AwardCard>
  )
}

/** The season's headline award winners: UPR No. 1, top scorer, Cup, game records, lineup efficiency. */
export function AwardsGrid({ awards, year }: { awards: SeasonAwardsResult; year: string }) {
  const { uprLeader, topScorer, cupChampion, highestGame, lowestGame, biggestBlowout, closestGame, bestLineup, worstLineup } = awards
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {uprLeader !== undefined && (
        <TeamAward
          label="UPR No. 1"
          memberId={uprLeader.memberId}
          year={year}
          value={uprLeader.upr.toFixed(2)}
          suffix="UPR"
          tier={uprLeader.tier}
          detail="Highest Unified Power Rating across the Union"
        />
      )}
      {topScorer !== undefined && (
        <TeamAward
          label="Top Scorer"
          memberId={topScorer.memberId}
          year={year}
          value={formatPoints(topScorer.pointsFor)}
          suffix="PF"
          tier={topScorer.tier}
          detail="Most regular-season points across the Union"
        />
      )}
      {cupChampion !== undefined && <CupAward winner={cupChampion} year={year} />}
      {highestGame !== undefined && <GameAward label="Highest Score" record={highestGame} year={year} />}
      {lowestGame !== undefined && <GameAward label="Lowest Score" record={lowestGame} year={year} />}
      {biggestBlowout !== undefined && <MatchupAward label="Biggest Blowout" record={biggestBlowout} year={year} />}
      {closestGame !== undefined && <MatchupAward label="Closest Game" record={closestGame} year={year} />}
      {bestLineup !== undefined && <LineupAwardCard label="Best Lineup Setter" award={bestLineup} year={year} />}
      {worstLineup !== undefined && <LineupAwardCard label="Most Left on the Bench" award={worstLineup} year={year} />}
      {bestLineup === undefined && (
        <p className="text-sm text-muted sm:col-span-2 lg:col-span-3">
          Lineup efficiency is available from 2021 (Premier only that season; all three leagues from 2022), so
          this season has no lineup awards.
        </p>
      )}
    </div>
  )
}
