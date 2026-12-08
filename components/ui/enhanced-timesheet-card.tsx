"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Calendar, 
  Clock, 
  DollarSign, 
  FileText, 
  CheckCircle, 
  XCircle, 
  Edit,
  Eye,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  User,
  TrendingUp,
  BarChart3,
  CalendarDays,
  Zap,
  Target,
  Timer,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface TimeBlock {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  description: string;
  hours: number;
}

interface TimesheetEntry {
  id: string;
  expertId?: string;
  expertName?: string;
  expertImage?: string;
  clientId?: string;
  clientName?: string;
  clientImage?: string;
  projectName: string;
  projectDescription?: string;
  date: string;
  hours: number;
  description: string;
  status: 'pending' | 'approved' | 'rejected' | 'revised';
  rate: number;
  totalAmount: number;
  submittedAt: string;
  timeBlocks?: TimeBlock[];
  timeline?: {
    startDate: string;
    endDate: string;
  };
  currency?: string;
  revisionNotes?: string;
}

interface EnhancedTimesheetCardProps {
  entry: TimesheetEntry;
  variant?: 'dashboard' | 'chat' | 'compact';
  showActions?: boolean;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  onView?: (id: string) => void;
  onEdit?: (id: string) => void;
  isOwnMessage?: boolean;
  isLoading?: boolean;
}

const currencies = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen" },
  { code: "CHF", symbol: "CHF", name: "Swiss Franc" },
  { code: "SEK", symbol: "kr", name: "Swedish Krona" },
  { code: "NOK", symbol: "kr", name: "Norwegian Krone" },
  { code: "DKK", symbol: "kr", name: "Danish Krone" },
  { code: "PLN", symbol: "zł", name: "Polish Zloty" },
  { code: "CZK", symbol: "Kč", name: "Czech Koruna" },
  { code: "HUF", symbol: "Ft", name: "Hungarian Forint" },
  { code: "RON", symbol: "lei", name: "Romanian Leu" },
  { code: "BGN", symbol: "лв", name: "Bulgarian Lev" },
  { code: "HRK", symbol: "kn", name: "Croatian Kuna" },
  { code: "RUB", symbol: "₽", name: "Russian Ruble" },
  { code: "TRY", symbol: "₺", name: "Turkish Lira" },
  { code: "CNY", symbol: "¥", name: "Chinese Yuan" },
  { code: "KRW", symbol: "₩", name: "South Korean Won" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar" },
  { code: "HKD", symbol: "HK$", name: "Hong Kong Dollar" },
  { code: "NZD", symbol: "NZ$", name: "New Zealand Dollar" },
  { code: "MXN", symbol: "$", name: "Mexican Peso" },
  { code: "BRL", symbol: "R$", name: "Brazilian Real" },
  { code: "ARS", symbol: "$", name: "Argentine Peso" },
  { code: "CLP", symbol: "$", name: "Chilean Peso" },
  { code: "COP", symbol: "$", name: "Colombian Peso" },
  { code: "PEN", symbol: "S/", name: "Peruvian Sol" },
  { code: "ZAR", symbol: "R", name: "South African Rand" },
  { code: "EGP", symbol: "£", name: "Egyptian Pound" },
  { code: "NGN", symbol: "₦", name: "Nigerian Naira" },
  { code: "KES", symbol: "KSh", name: "Kenyan Shilling" },
  { code: "GHS", symbol: "₵", name: "Ghanaian Cedi" },
  { code: "MAD", symbol: "DH", name: "Moroccan Dirham" },
  { code: "TND", symbol: "د.ت", name: "Tunisian Dinar" },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham" },
  { code: "SAR", symbol: "﷼", name: "Saudi Riyal" },
  { code: "QAR", symbol: "﷼", name: "Qatari Riyal" },
  { code: "KWD", symbol: "د.ك", name: "Kuwaiti Dinar" },
  { code: "BHD", symbol: ".د.ب", name: "Bahraini Dinar" },
  { code: "OMR", symbol: "﷼", name: "Omani Rial" },
  { code: "JOD", symbol: "د.ا", name: "Jordanian Dinar" },
  { code: "LBP", symbol: "£", name: "Lebanese Pound" },
  { code: "ILS", symbol: "₪", name: "Israeli Shekel" }
];

export default function EnhancedTimesheetCard({
  entry,
  variant = 'dashboard',
  showActions = true,
  onApprove,
  onReject,
  onView,
  onEdit,
  isOwnMessage = false,
  isLoading = false
}: EnhancedTimesheetCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  // Get currency details
  const selectedCurrency = currencies.find(c => c.code === entry.currency) || currencies.find(c => c.code === 'USD') || currencies[0];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'rejected':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'revised':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default:
        return 'bg-white/10 text-white border-white/10';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-4 w-4" />;
      case 'rejected':
        return <XCircle className="h-4 w-4" />;
      case 'revised':
        return <Edit className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getGradientClass = () => {
    if (variant === 'chat' && isOwnMessage) {
      return 'bg-blue-400/30 text-white border border-blue-300/40';
    }
    return 'bg-zinc-800/50 text-white border-2 border-white/10 shadow-lg hover:shadow-xl';
  };

  const getTextClass = (isPrimary = true) => {
    if (variant === 'chat' && isOwnMessage) {
      return isPrimary ? 'text-white' : 'text-blue-200';
    }
    return isPrimary ? 'text-white' : 'text-zinc-400';
  };

  const getAccentClass = () => {
    if (variant === 'chat' && isOwnMessage) {
      return 'text-blue-200';
    }
    return 'text-zinc-400';
  };

  if (variant === 'compact') {
    return (
      <Card className={`${getGradientClass()} transition-all duration-300`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border-2 border-pink-200">
                <AvatarImage src={entry.expertImage || entry.clientImage} />
                <AvatarFallback className="bg-gradient-to-br from-pink-500 to-rose-600 text-white font-semibold">
                  {(entry.expertName || entry.clientName || 'U').charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className={`font-semibold ${getTextClass()}`}>
                  {entry.expertName || entry.clientName}
                </h3>
                <p className={`text-sm ${getAccentClass()}`}>{entry.projectName}</p>
              </div>
            </div>
            <div className="text-right">
              <Badge className={getStatusColor(entry.status)}>
                <div className="flex items-center gap-1">
                  {getStatusIcon(entry.status)}
                  <span className="capitalize">{entry.status}</span>
                </div>
              </Badge>
              <p className={`text-sm font-medium mt-1 ${getTextClass()}`}>
                {selectedCurrency.symbol}{entry.totalAmount.toFixed(2)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${variant === 'chat' ? 'flex max-w-[90%] sm:max-w-[75%]' : 'w-full'} ${variant === 'chat' && isOwnMessage ? 'justify-end' : 'justify-start'}`}
    >
      <Card className={`w-full ${getGradientClass()}`}>
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-4">
              <Avatar className={`h-12 w-12 border-2 ${
                variant === 'chat' && isOwnMessage ? 'border-blue-300/40' : 'border-white/10'
              }`}>
                <AvatarImage src={entry.expertImage || entry.clientImage} />
                <AvatarFallback className={`${
                  variant === 'chat' && isOwnMessage ? 'bg-blue-400/30 text-white' : 'bg-white/10 text-white'
                } font-semibold border ${
                  variant === 'chat' && isOwnMessage ? 'border-blue-300/40' : 'border-white/10'
                }`}>
                  {(entry.expertName || entry.clientName || 'U').charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className={`font-semibold ${getTextClass()}`}>
                    {entry.expertName || entry.clientName}
                  </h3>
                  <Badge className={getStatusColor(entry.status)}>
                    <div className="flex items-center gap-1">
                      {getStatusIcon(entry.status)}
                      <span className="capitalize">{entry.status}</span>
                    </div>
                  </Badge>
                </div>
                <p className={`text-sm font-medium ${getTextClass()}`}>{entry.projectName}</p>
                {entry.projectDescription && (
                  <p className={`text-sm ${getAccentClass()} mt-1`}>{entry.projectDescription}</p>
                )}
              </div>
            </div>
            {variant === 'chat' && (
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className={`text-center p-3 rounded-lg border ${
                variant === 'chat' && isOwnMessage 
                  ? 'bg-blue-400/30 border-blue-300/40' 
                  : 'bg-white/10 border-white/10'
            }`}>
              <div className={`text-2xl font-bold ${
                variant === 'chat' && isOwnMessage ? 'text-white' : 'text-white'
              }`}>
                {entry.hours.toFixed(1)}
              </div>
              <div className={`text-xs ${getAccentClass()} mt-1`}>
                <Timer className="h-3 w-3 inline mr-1" />
                Hours
              </div>
            </div>
            <div className={`text-center p-3 rounded-lg border ${
                variant === 'chat' && isOwnMessage 
                  ? 'bg-blue-400/30 border-blue-300/40' 
                  : 'bg-white/10 border-white/10'
            }`}>
              <div className={`text-2xl font-bold ${
                variant === 'chat' && isOwnMessage ? 'text-white' : 'text-white'
              }`}>
                {selectedCurrency.symbol}{entry.rate}
              </div>
              <div className={`text-xs ${getAccentClass()} mt-1`}>
                <Target className="h-3 w-3 inline mr-1" />
                Rate/hr
              </div>
            </div>
            <div className={`text-center p-3 rounded-lg border ${
                variant === 'chat' && isOwnMessage 
                  ? 'bg-blue-400/30 border-blue-300/40' 
                  : 'bg-white/10 border-white/10'
            }`}>
              <div className={`text-2xl font-bold ${
                variant === 'chat' && isOwnMessage ? 'text-white' : 'text-white'
              }`}>
                {selectedCurrency.symbol}{entry.totalAmount.toFixed(2)}
              </div>
              <div className={`text-xs ${getAccentClass()} mt-1`}>
                <TrendingUp className="h-3 w-3 inline mr-1" />
                Total
              </div>
            </div>
          </div>

          {/* Timeline */}
          {entry.timeline && (
            <div className={`p-4 rounded-lg mb-4 border ${
                variant === 'chat' && isOwnMessage 
                  ? 'bg-blue-400/30 border-blue-300/40' 
                  : 'bg-white/10 border-white/10'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <Calendar className={`h-4 w-4 ${variant === 'chat' && isOwnMessage ? 'text-white' : 'text-white'}`} />
                <span className={`text-sm font-medium ${getTextClass()}`}>
                  Project Timeline
                </span>
              </div>
              <div className="text-sm">
                <span className={getAccentClass()}>
                  {formatDate(entry.timeline.startDate)} - {formatDate(entry.timeline.endDate)}
                </span>
              </div>
            </div>
          )}

          {/* Revision Notes */}
          {entry.revisionNotes && (
            <div className={`p-4 rounded-lg mb-4 border ${
              variant === 'chat' && isOwnMessage 
                ? 'bg-yellow-500/20 border-yellow-400/30' 
                : 'bg-yellow-500/20 border-yellow-500/30'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <Edit className={`h-4 w-4 ${
                  variant === 'chat' && isOwnMessage ? 'text-yellow-300' : 'text-yellow-400'
                }`} />
                <span className={`text-sm font-medium ${
                  variant === 'chat' && isOwnMessage ? 'text-yellow-200' : 'text-yellow-300'
                }`}>
                  Revision Notes
                </span>
              </div>
              <p className={`text-sm ${
                variant === 'chat' && isOwnMessage ? 'text-yellow-200' : 'text-yellow-300'
              }`}>{entry.revisionNotes}</p>
            </div>
          )}

          {/* Work Details */}
          <div className={`p-4 rounded-lg mb-4 border ${
            variant === 'chat' && isOwnMessage 
              ? 'bg-blue-400/30 border-blue-300/40' 
              : 'bg-white/10 border-white/10'
          }`}>
            <div className="flex items-center gap-2 mb-3">
              <Zap className="h-4 w-4" />
              <span className={`text-sm font-medium ${getTextClass()}`}>
                Work Details
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-3 w-3" />
                <span className={getAccentClass()}>
                  {formatDate(entry.date)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-3 w-3" />
                <span className={getAccentClass()}>
                  {entry.hours} hours
                </span>
              </div>
            </div>
            {entry.description && (
              <p className={`text-sm mt-2 ${getAccentClass()}`}>
                {entry.description}
              </p>
            )}
          </div>

          {/* Toggle Details */}
          {entry.timeBlocks && entry.timeBlocks.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDetails(!showDetails)}
              className={`w-full ${
                variant === 'chat' && isOwnMessage 
                  ? 'text-blue-100 hover:bg-blue-400/40' 
                  : 'text-zinc-400 hover:bg-white/10'
              }`}
            >
              {showDetails ? (
                <>
                  <ChevronUp className="h-4 w-4 mr-2" />
                  Hide Time Blocks
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4 mr-2" />
                  View Time Blocks
                </>
              )}
            </Button>
          )}

          {/* Detailed Time Blocks */}
          <AnimatePresence>
            {showDetails && entry.timeBlocks && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 space-y-3"
              >
                <div className="border-t pt-4">
                  <h4 className={`font-medium mb-3 ${getTextClass()}`}>
                    Time Blocks
                  </h4>
                  <div className="space-y-3">
                    {entry.timeBlocks.map((block, index) => (
                      <div
                        key={block.id}
                        className={`p-3 rounded-lg border ${
                variant === 'chat' && isOwnMessage 
                  ? 'bg-blue-400/30 border-blue-300/40' 
                  : 'bg-white/10 border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-sm font-medium ${getTextClass()}`}>
                            {formatDate(block.date)}
                          </span>
                          <span className={`text-sm ${getAccentClass()}`}>
                            {formatTime(block.startTime)} - {formatTime(block.endTime)}
                          </span>
                        </div>
                        <p className={`text-sm ${getAccentClass()}`}>
                          {block.description}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <Clock className="h-3 w-3" />
                          <span className={`text-xs ${getAccentClass()}`}>
                            {block.hours.toFixed(1)} hours
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Actions */}
          {showActions && entry.status === 'pending' && (
            <div className={`flex gap-2 mt-6 pt-4 border-t ${
              variant === 'chat' && isOwnMessage ? 'border-white/20' : 'border-white/10'
            }`}>
              {onApprove && (
                <Button
                  size="sm"
                  onClick={() => onApprove(entry.id)}
                  disabled={isLoading}
                  className={`flex-1 disabled:opacity-50 ${
                    variant === 'chat' && isOwnMessage
                      ? 'bg-white/20 hover:bg-white/30 text-white border border-white/30'
                      : 'bg-white text-black hover:bg-zinc-200'
                  }`}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  )}
                  {isLoading ? "Processing..." : "Approve"}
                </Button>
              )}
              
              {onReject && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onReject(entry.id)}
                  disabled={isLoading}
                  className={`flex-1 disabled:opacity-50 ${
                    variant === 'chat' && isOwnMessage
                      ? 'border-white/30 text-white hover:bg-white/20'
                      : 'border-white/10 text-white hover:bg-white/10'
                  }`}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <XCircle className="h-4 w-4 mr-2" />
                  )}
                  {isLoading ? "Processing..." : "Reject"}
                </Button>
              )}
              
              {onEdit && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onEdit(entry.id)}
                  className="flex-1"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              )}
            </div>
          )}

          {/* View Details Button */}
          {onView && (
            <div className="mt-4">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onView(entry.id)}
                className="w-full"
              >
                <Eye className="h-4 w-4 mr-2" />
                View Full Details
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
