'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminStore } from '@/store/auth'
import { motion } from 'framer-motion'

export default function Home() {
  const { admin } = useAdminStore()
  const router = useRouter()
  useEffect(() => {
    if (admin) router.replace('/dashboard')
    else router.replace('/login')
  }, [admin, router])
  return (
    <div className="flex items-center justify-center min-h-screen">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full"
      />
    </div>
  )
}
