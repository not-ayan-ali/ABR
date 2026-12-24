import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { BookOpen, FileText, Eye, Star } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

// Returned by the admin_dashboard_stats function in supabase/schema.sql
interface DashboardStats {
  total_novels: number
  novels_last_30_days: number
  total_episodes: number
  episodes_last_7_days: number
  total_reads: number
  reads_this_week: number
  reads_prior_week: number
  avg_rating: number
  rating_count: number
  reads_by_day: { date: string; reads: number }[]
  categories: { name: string; value: number }[]
  novels: {
    id: string
    title: string
    reads: number
    readers: number
    favorites: number
    avg_rating: number | null
  }[]
}

const readsTrend = ({ reads_this_week, reads_prior_week }: DashboardStats) => {
  if (reads_prior_week === 0) return reads_this_week > 0 ? `${reads_this_week} this week` : 'None this week'
  const change = Math.round(((reads_this_week - reads_prior_week) / reads_prior_week) * 100)
  return `${change >= 0 ? '+' : ''}${change}% vs last week`
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    supabase.rpc('admin_dashboard_stats', { tz }).then(({ data, error }) => {
      if (error) setError(error.message)
      else setStats(data as DashboardStats)
    })
  }, [])

  if (error) {
    return <div className="p-3 bg-error/20 text-error rounded text-sm">Could not load the dashboard: {error}</div>
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-secondary"></div>
      </div>
    )
  }

  const readsOverTime = stats.reads_by_day.map(({ date, reads }) => ({
    // Noon, so the weekday does not shift with the browser's time zone
    day: new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' }),
    reads,
  }))
  const categoryData = stats.categories.map((category) => ({
    ...category,
    percentage: Math.round((category.value / stats.total_novels) * 100),
  }))

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<BookOpen className="w-5 h-5" />}
          label="Total Novels"
          value={stats.total_novels.toString()}
          subtext={stats.novels_last_30_days > 0 ? `+${stats.novels_last_30_days} this month` : 'None this month'}
        />
        <StatCard
          icon={<FileText className="w-5 h-5" />}
          label="Total Episodes"
          value={stats.total_episodes.toString()}
          subtext={stats.episodes_last_7_days > 0 ? `+${stats.episodes_last_7_days} this week` : 'None this week'}
        />
        <StatCard
          icon={<Eye className="w-5 h-5" />}
          label="Total Reads"
          value={stats.total_reads >= 1000 ? `${(stats.total_reads / 1000).toFixed(1)}k` : stats.total_reads.toString()}
          subtext={readsTrend(stats)}
        />
        <StatCard
          icon={<Star className="w-5 h-5" />}
          label="Avg Rating"
          value={stats.rating_count > 0 ? stats.avg_rating.toString() : '—'}
          subtext={`Across ${stats.rating_count} ratings`}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Reads over Time */}
        <div className="lg:col-span-2 border border-outline-variant rounded-md p-6 bg-surface-container-low">
          <h3 className="text-sm font-semibold text-on-surface mb-4">Reads over Time (last 7 days)</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={readsOverTime}>
              <defs>
                <linearGradient id="colorReads" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#e9c176" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#e9c176" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#46464d" />
              <XAxis dataKey="day" stroke="#909098" fontSize={12} />
              <YAxis allowDecimals={false} stroke="#909098" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#151e3a',
                  border: '1px solid #46464d',
                  borderRadius: '4px',
                  color: '#dce1ff',
                }}
              />
              <Area
                type="monotone"
                dataKey="reads"
                stroke="#e9c176"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorReads)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Category Breakdown */}
        <div className="border border-outline-variant rounded-md p-6 bg-surface-container-low">
          <h3 className="text-sm font-semibold text-on-surface mb-4">Category Breakdown</h3>
          <div className="space-y-4">
            {categoryData.map((cat) => (
              <div key={cat.name}>
                <div className="flex justify-between items-center mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-secondary"></div>
                    <span className="text-sm text-on-surface">{cat.name}</span>
                  </div>
                  <span className="text-sm text-on-surface-variant">{cat.percentage}%</span>
                </div>
                <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                  <div
                    className="h-full bg-secondary rounded-full"
                    style={{ width: `${cat.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
            {categoryData.length === 0 && (
              <p className="text-sm text-on-surface-variant text-center py-4">No data yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Per-novel figures */}
      <div className="border border-outline-variant rounded-md bg-surface-container-low overflow-x-auto">
        <h3 className="text-sm font-semibold text-on-surface p-6 pb-4">Performance by Novel</h3>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-y border-outline-variant text-xs text-on-surface-variant uppercase bg-surface-container">
              <th className="px-6 py-3">Novel</th>
              <th className="px-6 py-3">Episode reads</th>
              <th className="px-6 py-3">Readers</th>
              <th className="px-6 py-3">Favorites</th>
              <th className="px-6 py-3">Avg rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant text-on-surface-variant">
            {stats.novels.map((novel) => (
              <tr key={novel.id}>
                <td className="px-6 py-2 font-urdu text-on-surface">{novel.title}</td>
                <td className="px-6 py-2">{novel.reads}</td>
                <td className="px-6 py-2">{novel.readers}</td>
                <td className="px-6 py-2">{novel.favorites}</td>
                <td className="px-6 py-2">{novel.avg_rating ?? '—'}</td>
              </tr>
            ))}
            {stats.novels.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-6 text-center">No novels yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, subtext }: { icon: React.ReactNode; label: string; value: string; subtext: string }) {
  return (
    <div className="border border-outline-variant rounded-md p-5 bg-surface-container-low">
      <div className="flex justify-between items-start mb-3">
        <span className="text-sm text-on-surface-variant">{label}</span>
        <span className="text-on-surface-variant">{icon}</span>
      </div>
      <div className="text-3xl font-bold text-secondary mb-1">{value}</div>
      <div className="text-xs text-on-surface-variant">{subtext}</div>
    </div>
  )
}
