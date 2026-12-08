"use client";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import ClientDemo from "./ClientDemo";
import ExpertDemo from "./ExpertDemo";

interface DemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "client" | "expert";
}

export default function DemoModal({ isOpen, onClose, type }: DemoModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="
          max-sm:inset-0 max-sm:left-0 max-sm:top-0 max-sm:translate-x-0 max-sm:translate-y-0
          max-sm:w-screen max-sm:h-screen max-sm:max-w-none max-sm:max-h-none max-sm:rounded-none
          sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2
          sm:w-full sm:max-w-4xl sm:h-[90vh] sm:max-h-[90vh]
          p-0 bg-[#05070f] text-white border-0
        "
      >
        <DialogTitle className="sr-only">
          {type === "client" ? "Client Dashboard Demo" : "Expert Dashboard Demo"}
        </DialogTitle>
        <div className="relative flex h-full max-h-screen w-full flex-col overflow-hidden">
          {/* Demo Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={type}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="flex-1 overflow-y-auto"
            >
              {type === "client" ? <ClientDemo /> : <ExpertDemo />}
            </motion.div>
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}