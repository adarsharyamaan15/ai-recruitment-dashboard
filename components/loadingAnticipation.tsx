import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

export function LoadingAnticipation() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 2.5 }}
        className="flex flex-col items-center gap-6 bg-blue-50 rounded-2xl shadow-lg p-10 max-w-md w-full"
      >
        <Loader2 className="animate-spin text-blue-600 w-16 h-16 mb-2" />
        <h2 className="text-2xl font-bold text-center">Searching for the best experts based on your needs...</h2>
        <p className="text-gray-500 text-center max-w-xs">Our AI is matching you with top-tier, pre-vetted professionals. Hang tight, this only takes a moment!</p>
      </motion.div>
    </div>
  );
} 