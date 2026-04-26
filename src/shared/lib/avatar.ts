const GRADIENTS = [
  'from-violet-400 to-purple-600',
  'from-indigo-400 to-blue-600',
  'from-pink-400 to-rose-600',
  'from-emerald-400 to-teal-600',
  'from-amber-400 to-orange-600',
  'from-cyan-400 to-sky-600',
  'from-fuchsia-400 to-violet-600',
  'from-lime-400 to-green-600',
]

export function avatarGradient(userId: number): string {
  return GRADIENTS[userId % GRADIENTS.length]
}

export function avatarInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return (name.slice(0, 2)).toUpperCase()
}
