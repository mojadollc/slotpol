'use client'
import { motion } from 'framer-motion'

const PROVIDER_COLORS: Record<string, string> = {
  'NetEnt': '#00d4aa',
  'Novomatic': '#ff6b35',
  'CT Interactive': '#4ecdc4',
  'AGT': '#a855f7',
  'Aristocrat': '#f59e0b',
  'BetSoft': '#ef4444',
  'IGT': '#3b82f6',
  'Megajack': '#ec4899',
  "Play'n GO": '#10b981',
  'Playtech': '#6366f1',
}

const PROVIDER_EMOJIS: Record<string, string> = {
  'NetEnt': '🌊', 'Novomatic': '🎯', 'CT Interactive': '💎',
  'AGT': '⚡', 'Aristocrat': '👑', 'BetSoft': '🎭',
  'IGT': '🏆', 'Megajack': '🃏', "Play'n GO": '🌟', 'Playtech': '🎪',
}

interface GameCardProps {
  name: string
  prov: string
  rtp: number[]
  sx: number
  sy: number
  onClick: () => void
}

export default function GameCard({ name, prov, rtp, sx, sy, onClick }: GameCardProps) {
  const color = PROVIDER_COLORS[prov] || '#d946ef'
  const emoji = PROVIDER_EMOJIS[prov] || '🎰'
  const maxRtp = rtp ? Math.max(...rtp).toFixed(1) : '95.0'

  return (
    <motion.div
      whileHover={{ scale: 1.04, y: -4 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="glass rounded-2xl overflow-hidden cursor-pointer group relative"
      style={{ borderColor: `${color}22` }}
    >
      {/* Game visual */}
      <div className="relative h-36 flex items-center justify-center overflow-hidden"
        style={{ background: `radial-gradient(ellipse at center, ${color}22 0%, #0a0a0f 70%)` }}>
        <motion.span
          className="text-5xl"
          animate={{ rotate: [0, 5, -5, 0], scale: [1, 1.05, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        >{emoji}</motion.span>

        {/* Grid badge */}
        <div className="absolute top-2 right-2 bg-black/50 rounded-lg px-2 py-1 text-xs text-gray-300">
          {sx}×{sy}
        </div>

        {/* RTP badge */}
        <div className="absolute top-2 left-2 rounded-lg px-2 py-1 text-xs font-bold"
          style={{ background: `${color}33`, color }}>
          {maxRtp}%
        </div>

        {/* Hover overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          whileHover={{ opacity: 1 }}
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: `${color}22` }}
        >
          <span className="bg-white text-black font-bold px-4 py-2 rounded-xl text-sm">
            Play Now
          </span>
        </motion.div>
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="font-bold text-sm text-white truncate group-hover:text-brand-300 transition-colors">
          {name}
        </h3>
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs font-medium" style={{ color }}>{prov}</span>
          <span className="text-xs text-gray-500">{rtp?.length || 0} RTPs</span>
        </div>
      </div>

      {/* Bottom glow on hover */}
      <motion.div
        initial={{ opacity: 0 }}
        whileHover={{ opacity: 1 }}
        className="absolute bottom-0 left-0 right-0 h-0.5"
        style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }}
      />
    </motion.div>
  )
}
