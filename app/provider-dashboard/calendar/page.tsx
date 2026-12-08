"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarCheck,
  Clock,
  EyeOff,
  Eye,
  Plus,
  Trash2,
  Settings,
  User,
  Calendar as CalendarIcon,
  Users,
  Video,
  MapPin,
  Save,
  Loader2,
  AlertTriangle,
  CheckCircle,
  X,
  ExternalLink,
  Copy,
  RefreshCw
} from "lucide-react";
import Calendar from "react-calendar";
import 'react-calendar/dist/Calendar.css';
import './calendar.css';

// Types for our calendar data
interface AvailabilitySlot {
  id?: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

interface BlackoutDate {
  id?: string;
  date: Date;
  reason?: string;
}

interface ProviderSettings {
  isVisibleInSearch: boolean;
  timezone: string;
  autoAcceptBookings: boolean;
  bookingBuffer: number;
}

interface CalendarBooking {
  id: string;
  title: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  status: string;
  client: {
    name: string;
    email: string;
  };
  meetingLink?: string;
  notes?: string;
}

const daysOfWeek = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" }
];

const timeSlots = Array.from({ length: 48 }, (_, i) => {
  const hour = Math.floor(i / 2);
  const minute = i % 2 === 0 ? "00" : "30";
  const time = `${hour.toString().padStart(2, "0")}:${minute}`;
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  const ampm = hour < 12 ? "AM" : "PM";
  return {
    value: time,
    label: `${displayHour}:${minute} ${ampm}`
  };
});

function timeToMinutes(time: string): number {
  const [hour, minute] = time.split(":");
  const hoursNum = parseInt(hour, 10);
  const minutesNum = parseInt(minute, 10);
  return hoursNum * 60 + minutesNum;
}

function rangesOverlap(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && startB < endA;
}

function validateAvailabilitySlots(slots: AvailabilitySlot[]): string | null {
  const message = "Kindly add unique time slots which aren't overlapping";

  const slotsByDay = new Map<number, AvailabilitySlot[]>();
  for (const slot of slots) {
    const start = timeToMinutes(slot.startTime);
    const end = timeToMinutes(slot.endTime);
    if (end <= start) {
      return "End time must be later than start time";
    }
    const dayList = slotsByDay.get(slot.dayOfWeek) ?? [];
    dayList.push(slot);
    slotsByDay.set(slot.dayOfWeek, dayList);
  }

  for (const [, daySlots] of slotsByDay) {
    const normalized = daySlots
      .map((s) => ({
        start: timeToMinutes(s.startTime),
        end: timeToMinutes(s.endTime),
        key: `${s.startTime}-${s.endTime}`
      }))
      .sort((a, b) => a.start - b.start);

    const seen = new Set<string>();
    for (let i = 0; i < normalized.length; i++) {
      const current = normalized[i];
      if (seen.has(current.key)) {
        return message;
      }
      seen.add(current.key);
      if (i > 0) {
        const prev = normalized[i - 1];
        if (rangesOverlap(prev.start, prev.end, current.start, current.end)) {
          return message;
        }
      }
    }
  }

  return null;
}

export default function CalendarPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // State for availability
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [newSlot, setNewSlot] = useState<Partial<AvailabilitySlot>>({
    dayOfWeek: 1,
    startTime: "09:00",
    endTime: "17:00"
  });

  // State for settings
  const [settings, setSettings] = useState<ProviderSettings>({
    isVisibleInSearch: true,
    timezone: "Asia/Kolkata",
    autoAcceptBookings: false,
    bookingBuffer: 30
  });

  // State for blackout dates
  const [blackoutDates, setBlackoutDates] = useState<BlackoutDate[]>([]);
  const [selectedBlackoutDate, setSelectedBlackoutDate] = useState<Date | null>(null);
  const [blackoutReason, setBlackoutReason] = useState("");

  // State for bookings
  const [bookings, setBookings] = useState<CalendarBooking[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedBooking, setSelectedBooking] = useState<CalendarBooking | null>(null);
  
  // State for year navigation
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [showYearInput, setShowYearInput] = useState(false);
  
  // State for filters
  const [bookingFilter, setBookingFilter] = useState<'all' | 'pending' | 'active' | 'completed'>('all');

  // Load initial data
  useEffect(() => {
    if (session?.user?.id) {
      loadCalendarData();
    }
  }, [session?.user?.id]);

  const loadCalendarData = async () => {
    try {
      setLoading(true);
      
      // Load availability, settings, blackout dates, and bookings
      const [availabilityRes, settingsRes, blackoutRes, bookingsRes] = await Promise.all([
        fetch('/api/provider/calendar/availability'),
        fetch('/api/provider/calendar/settings'),
        fetch('/api/provider/calendar/blackout'),
        fetch('/api/provider/calendar/bookings')
      ]);

      if (availabilityRes.ok) {
        const availabilityData = await availabilityRes.json();
        setAvailability(availabilityData);
      } else {
        console.error('Failed to load availability:', availabilityRes.statusText);
      }

      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setSettings(settingsData);
      } else {
        console.error('Failed to load settings:', settingsRes.statusText);
      }

      if (blackoutRes.ok) {
        const blackoutData = await blackoutRes.json();
        const processedBlackoutDates = blackoutData.map((bd: any) => ({
          ...bd,
          date: new Date(bd.date)
        }));
        setBlackoutDates(processedBlackoutDates);
      } else {
        console.error('Failed to load blackout dates:', blackoutRes.statusText);
      }

      if (bookingsRes.ok) {
        const bookingsData = await bookingsRes.json();
        const processedBookings = bookingsData.map((booking: any) => ({
          ...booking,
          startTime: new Date(booking.startTime),
          endTime: new Date(booking.endTime)
        }));
        setBookings(processedBookings);
      } else {
        console.error('Failed to load bookings:', bookingsRes.statusText);
      }
    } catch (error) {
      console.error('Failed to load calendar data:', error);
      toast.error('Failed to load calendar data');
    } finally {
      setLoading(false);
    }
  };

  const saveAvailability = async () => {
    try {
      setSaving(true);
      // Validate for duplicates and overlaps before sending to server
      const validationError = validateAvailabilitySlots(availability);
      if (validationError) {
        toast.error(validationError);
        return;
      }
      const response = await fetch('/api/provider/calendar/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ availability })
      });

      if (response.ok) {
        toast.success('Availability saved successfully');
      } else {
        // Try to surface server error message
        let message = 'Failed to save availability';
        try {
          const data = await response.json();
          if (data?.error && typeof data.error === 'string') {
            message = data.error;
          }
        } catch {}
        toast.error(message);
      }
    } catch (error) {
      toast.error('Failed to save availability');
    } finally {
      setSaving(false);
    }
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      const response = await fetch('/api/provider/calendar/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });

      if (response.ok) {
        toast.success('Settings saved successfully');
      } else {
        toast.error('Failed to save settings');
      }
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const addTimeSlot = () => {
    if (newSlot.dayOfWeek !== undefined && newSlot.startTime && newSlot.endTime) {
      // Validate end > start
      const start = timeToMinutes(newSlot.startTime);
      const end = timeToMinutes(newSlot.endTime);
      if (end <= start) {
        toast.error('End time must be later than start time');
        return;
      }

      const candidate: AvailabilitySlot = {
        dayOfWeek: newSlot.dayOfWeek,
        startTime: newSlot.startTime,
        endTime: newSlot.endTime
      };

      // Check duplicate with existing
      const duplicate = availability.some((slot) =>
        slot.dayOfWeek === candidate.dayOfWeek &&
        slot.startTime === candidate.startTime &&
        slot.endTime === candidate.endTime
      );
      if (duplicate) {
        toast.error('Please add unique, non-overlapping time slots');
        return;
      }

      // Check overlap with existing (same day)
      const overlaps = availability.some((slot) =>
        slot.dayOfWeek === candidate.dayOfWeek &&
        rangesOverlap(timeToMinutes(slot.startTime), timeToMinutes(slot.endTime), start, end)
      );
      if (overlaps) {
        toast.error('Please add unique, non-overlapping time slots');
        return;
      }

      setAvailability([...availability, candidate]);
      setNewSlot({
        dayOfWeek: 1,
        startTime: "09:00",
        endTime: "17:00"
      });
    }
  };

  const removeTimeSlot = (index: number) => {
    setAvailability(availability.filter((_, i) => i !== index));
  };

  const addBlackoutDate = async () => {
    if (selectedBlackoutDate) {
      try {
        const response = await fetch('/api/provider/calendar/blackout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            date: selectedBlackoutDate.toISOString(),
            reason: blackoutReason
          })
        });

        if (response.ok) {
          const newBlackoutDate = await response.json();
          setBlackoutDates([...blackoutDates, {
            ...newBlackoutDate,
            date: new Date(newBlackoutDate.date)
          }]);
          setSelectedBlackoutDate(null);
          setBlackoutReason("");
          toast.success('Blackout date added');
        } else {
          toast.error('Failed to add blackout date');
        }
      } catch (error) {
        toast.error('Failed to add blackout date');
      }
    }
  };

  const removeBlackoutDate = async (id: string) => {
    try {
      const response = await fetch(`/api/provider/calendar/blackout/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setBlackoutDates(blackoutDates.filter(bd => bd.id !== id));
        toast.success('Blackout date removed');
      } else {
        toast.error('Failed to remove blackout date');
      }
    } catch (error) {
      toast.error('Failed to remove blackout date');
    }
  };

  const updateBookingStatus = async (bookingId: string, status: string) => {
    try {
      const response = await fetch(`/api/provider/calendar/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });

      if (response.ok) {
        const updatedBooking = await response.json();
        setBookings(bookings.map(booking => 
          booking.id === bookingId 
            ? { ...booking, status: updatedBooking.status }
            : booking
        ));
        
        if (selectedBooking?.id === bookingId) {
          setSelectedBooking({ ...selectedBooking, status: updatedBooking.status });
        }
        
        toast.success(`Booking ${status.toLowerCase()}`);
      } else {
        toast.error('Failed to update booking');
      }
    } catch (error) {
      toast.error('Failed to update booking');
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy to clipboard');
    }
  };

  const formatTime = (time: string) => {
    const [hour, minute] = time.split(':');
    const hourNum = parseInt(hour);
    const displayHour = hourNum === 0 ? 12 : hourNum > 12 ? hourNum - 12 : hourNum;
    const ampm = hourNum < 12 ? 'AM' : 'PM';
    return `${displayHour}:${minute} ${ampm}`;
  };

  const getDayBookings = (date: Date) => {
    const dayBookings = bookings.filter(booking => {
      const bookingDate = new Date(booking.startTime);
      return bookingDate.toDateString() === date.toDateString();
    });
    return dayBookings;
  };

  const isBlackoutDate = (date: Date) => {
    return blackoutDates.some(bd => bd.date.toDateString() === date.toDateString());
  };

  // Year navigation functions
  const handleYearChange = (newYear: number) => {
    // Prevent going beyond current year
    const currentYear = new Date().getFullYear();
    if (newYear > currentYear) {
      toast.error('Cannot navigate to future years');
      return;
    }
    
    // Prevent going before 1900
    if (newYear < 1900) {
      toast.error('Cannot navigate before year 1900');
      return;
    }
    
    setCalendarYear(newYear);
    const newDate = new Date(selectedDate);
    newDate.setFullYear(newYear);
    setSelectedDate(newDate);
    setShowYearInput(false);
  };

  const handleYearInputKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const input = e.target as HTMLInputElement;
      const year = parseInt(input.value);
      const currentYear = new Date().getFullYear();
      
      if (year >= 1900 && year <= currentYear) {
        handleYearChange(year);
      } else {
        toast.error(`Please enter a valid year between 1900 and ${currentYear}`);
      }
    }
  };

  const toggleYearInput = () => {
    setShowYearInput(!showYearInput);
  };

  if (loading) {
    return (
      <div className="bg-black min-h-screen">
        <div className="container mx-auto max-w-7xl 2xl:max-w-[1600px] px-4 lg:px-6 xl:px-8 2xl:px-16 py-6 space-y-8">
          {/* Header Skeleton */}
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-8 w-64 bg-zinc-800" />
              <Skeleton className="h-4 w-96 bg-zinc-800" />
            </div>
            <div className="flex gap-3">
              <Skeleton className="h-9 w-20 bg-zinc-800 rounded-lg" />
              <Skeleton className="h-9 w-32 bg-zinc-800 rounded-full" />
            </div>
          </div>

          {/* Quick Stats Skeleton */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-5 w-5 bg-zinc-800" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-20 bg-zinc-800" />
                      <Skeleton className="h-6 w-12 bg-zinc-800" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Main Content Grid Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Settings & Availability Skeleton */}
            <div className="lg:col-span-1 space-y-6">
              <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
                <CardHeader>
                  <Skeleton className="h-6 w-32 bg-zinc-800" />
                </CardHeader>
                <CardContent className="space-y-4">
                  <Skeleton className="h-10 w-full bg-zinc-800 rounded-lg" />
                  <Skeleton className="h-10 w-full bg-zinc-800 rounded-lg" />
                  <Skeleton className="h-20 w-full bg-zinc-800 rounded-lg" />
                </CardContent>
              </Card>
            </div>

            {/* Calendar View Skeleton */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
                <CardHeader>
                  <Skeleton className="h-6 w-40 bg-zinc-800" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-96 w-full bg-zinc-800 rounded-lg" />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-black min-h-screen">
      <div className="container mx-auto max-w-7xl 2xl:max-w-[1600px] px-4 lg:px-6 xl:px-8 2xl:px-16 py-6 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white font-[var(--font-space-grotesk)] flex items-center gap-3">
              <CalendarCheck className="h-8 w-8 text-white" />
              Calendar & Availability
            </h1>
            <p className="text-zinc-400 mt-2">
              Manage your schedule, availability, and upcoming bookings
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              onClick={loadCalendarData}
              disabled={loading}
              className="flex items-center gap-2 bg-white/10 border-white/10 text-white hover:bg-white/20"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Refresh
            </Button>
            
            <Badge variant={settings.isVisibleInSearch ? "default" : "secondary"} className={settings.isVisibleInSearch ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" : "bg-white/10 text-white border-white/10"}>
              {settings.isVisibleInSearch ? (
                <>
                  <Eye className="h-3 w-3 mr-1" />
                  Visible to Clients
                </>
              ) : (
                <>
                  <EyeOff className="h-3 w-3 mr-1" />
                  Hidden from Search
                </>
              )}
            </Badge>
          </div>
        </div>



        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <CalendarCheck className="h-5 w-5 text-white" />
                <div>
                  <p className="text-sm text-zinc-400">Total Bookings</p>
                  <p className="text-2xl font-bold text-white">{bookings.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-blue-400" />
                <div>
                  <p className="text-sm text-zinc-400">Pending</p>
                  <p className="text-2xl font-bold text-white">
                    {bookings.filter(b => b.status === 'PENDING').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-emerald-400" />
                <div>
                  <p className="text-sm text-zinc-400">Completed</p>
                  <p className="text-2xl font-bold text-white">
                    {bookings.filter(b => b.status === 'COMPLETED').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-400" />
                <div>
                  <p className="text-sm text-zinc-400">Blackout Days</p>
                  <p className="text-2xl font-bold text-white">{blackoutDates.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Panel: Settings & Availability */}
          <div className="space-y-6">
            {/* Visibility & Settings */}
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Settings className="h-5 w-5" />
                  Profile Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Visibility Toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="visibility" className="text-base font-medium text-white">
                      Profile Visibility
                    </Label>
                    <p className="text-sm text-zinc-400">
                      Hide your profile from client search results
                    </p>
                  </div>
                  <Switch
                    id="visibility"
                    checked={settings.isVisibleInSearch}
                    onCheckedChange={(checked) => 
                      setSettings({ ...settings, isVisibleInSearch: checked })
                    }
                  />
                </div>



                {/* Timezone */}
                <div className="space-y-2">
                  <Label htmlFor="timezone" className="text-base font-medium text-white">
                    Timezone
                  </Label>
                  <p className="text-sm text-zinc-400">
                    Your local timezone for scheduling
                  </p>
                  <Select
                    value={settings.timezone}
                    onValueChange={(value) => 
                      setSettings({ ...settings, timezone: value })
                    }
                  >
                    <SelectTrigger className="bg-zinc-800/50 text-white border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900/50 backdrop-blur-md border-white/10">
                      <ScrollArea className="h-80">
                        {/* Asia Pacific */}
                        <div className="px-2 py-1.5">
                          <p className="text-xs font-semibold text-zinc-500 uppercase">Asia Pacific</p>
                        </div>
                        <SelectItem value="Asia/Kolkata" className="text-white hover:bg-white/10">India (IST)</SelectItem>
                        <SelectItem value="Asia/Dubai" className="text-white hover:bg-white/10">Dubai (GST)</SelectItem>
                        <SelectItem value="Asia/Singapore" className="text-white hover:bg-white/10">Singapore (SGT)</SelectItem>
                        <SelectItem value="Asia/Hong_Kong" className="text-white hover:bg-white/10">Hong Kong (HKT)</SelectItem>
                        <SelectItem value="Asia/Shanghai" className="text-white hover:bg-white/10">Shanghai (CST)</SelectItem>
                        <SelectItem value="Asia/Tokyo" className="text-white hover:bg-white/10">Tokyo (JST)</SelectItem>
                        <SelectItem value="Asia/Seoul" className="text-white hover:bg-white/10">Seoul (KST)</SelectItem>
                        <SelectItem value="Asia/Bangkok" className="text-white hover:bg-white/10">Bangkok (ICT)</SelectItem>
                        <SelectItem value="Asia/Jakarta" className="text-white hover:bg-white/10">Jakarta (WIB)</SelectItem>
                        <SelectItem value="Asia/Manila" className="text-white hover:bg-white/10">Manila (PHT)</SelectItem>
                        <SelectItem value="Australia/Sydney" className="text-white hover:bg-white/10">Sydney (AEDT)</SelectItem>
                        <SelectItem value="Australia/Melbourne" className="text-white hover:bg-white/10">Melbourne (AEDT)</SelectItem>
                        <SelectItem value="Australia/Perth" className="text-white hover:bg-white/10">Perth (AWST)</SelectItem>
                        <SelectItem value="Pacific/Auckland" className="text-white hover:bg-white/10">Auckland (NZDT)</SelectItem>
                        
                        {/* Europe */}
                        <div className="px-2 py-1.5 mt-2">
                          <p className="text-xs font-semibold text-zinc-500 uppercase">Europe</p>
                        </div>
                        <SelectItem value="Europe/London" className="text-white hover:bg-white/10">London (GMT/BST)</SelectItem>
                        <SelectItem value="Europe/Paris" className="text-white hover:bg-white/10">Paris (CET/CEST)</SelectItem>
                        <SelectItem value="Europe/Berlin" className="text-white hover:bg-white/10">Berlin (CET/CEST)</SelectItem>
                        <SelectItem value="Europe/Rome" className="text-white hover:bg-white/10">Rome (CET/CEST)</SelectItem>
                        <SelectItem value="Europe/Madrid" className="text-white hover:bg-white/10">Madrid (CET/CEST)</SelectItem>
                        <SelectItem value="Europe/Amsterdam" className="text-white hover:bg-white/10">Amsterdam (CET/CEST)</SelectItem>
                        <SelectItem value="Europe/Stockholm" className="text-white hover:bg-white/10">Stockholm (CET/CEST)</SelectItem>
                        <SelectItem value="Europe/Zurich" className="text-white hover:bg-white/10">Zurich (CET/CEST)</SelectItem>
                        <SelectItem value="Europe/Moscow" className="text-white hover:bg-white/10">Moscow (MSK)</SelectItem>
                        <SelectItem value="Europe/Istanbul" className="text-white hover:bg-white/10">Istanbul (TRT)</SelectItem>
                        
                        {/* Americas */}
                        <div className="px-2 py-1.5 mt-2">
                          <p className="text-xs font-semibold text-zinc-500 uppercase">Americas</p>
                        </div>
                        <SelectItem value="America/New_York" className="text-white hover:bg-white/10">New York (EST/EDT)</SelectItem>
                        <SelectItem value="America/Chicago" className="text-white hover:bg-white/10">Chicago (CST/CDT)</SelectItem>
                        <SelectItem value="America/Denver" className="text-white hover:bg-white/10">Denver (MST/MDT)</SelectItem>
                        <SelectItem value="America/Los_Angeles" className="text-white hover:bg-white/10">Los Angeles (PST/PDT)</SelectItem>
                        <SelectItem value="America/Toronto" className="text-white hover:bg-white/10">Toronto (EST/EDT)</SelectItem>
                        <SelectItem value="America/Vancouver" className="text-white hover:bg-white/10">Vancouver (PST/PDT)</SelectItem>
                        <SelectItem value="America/Mexico_City" className="text-white hover:bg-white/10">Mexico City (CST/CDT)</SelectItem>
                        <SelectItem value="America/Sao_Paulo" className="text-white hover:bg-white/10">São Paulo (BRT)</SelectItem>
                        <SelectItem value="America/Buenos_Aires" className="text-white hover:bg-white/10">Buenos Aires (ART)</SelectItem>
                        <SelectItem value="America/Lima" className="text-white hover:bg-white/10">Lima (PET)</SelectItem>
                        
                        {/* Africa & Middle East */}
                        <div className="px-2 py-1.5 mt-2">
                          <p className="text-xs font-semibold text-zinc-500 uppercase">Africa & Middle East</p>
                        </div>
                        <SelectItem value="Africa/Cairo" className="text-white hover:bg-white/10">Cairo (EET)</SelectItem>
                        <SelectItem value="Africa/Johannesburg" className="text-white hover:bg-white/10">Johannesburg (SAST)</SelectItem>
                        <SelectItem value="Africa/Lagos" className="text-white hover:bg-white/10">Lagos (WAT)</SelectItem>
                        <SelectItem value="Africa/Nairobi" className="text-white hover:bg-white/10">Nairobi (EAT)</SelectItem>
                        <SelectItem value="Asia/Riyadh" className="text-white hover:bg-white/10">Riyadh (AST)</SelectItem>
                        <SelectItem value="Asia/Tehran" className="text-white hover:bg-white/10">Tehran (IRST)</SelectItem>
                        <SelectItem value="Asia/Jerusalem" className="text-white hover:bg-white/10">Jerusalem (IST)</SelectItem>
                        
                        {/* UTC */}
                        <div className="px-2 py-1.5 mt-2">
                          <p className="text-xs font-semibold text-zinc-500 uppercase">Other</p>
                        </div>
                        <SelectItem value="UTC" className="text-white hover:bg-white/10">UTC (Coordinated Universal Time)</SelectItem>
                    </ScrollArea>
                  </SelectContent>
                </Select>
              </div>

                <Separator className="bg-white/10" />

                {/* Booking Buffer */}
                <div className="space-y-2">
                  <Label htmlFor="buffer" className="text-base font-medium text-white">
                    Booking Buffer (minutes)
                  </Label>
                  <p className="text-sm text-zinc-400">
                    Minimum time between bookings
                  </p>
                  <Select
                    value={settings.bookingBuffer.toString()}
                    onValueChange={(value) => 
                      setSettings({ ...settings, bookingBuffer: parseInt(value) })
                    }
                  >
                    <SelectTrigger className="bg-zinc-800/50 text-white border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900/50 backdrop-blur-md border-white/10">
                      <SelectItem value="15" className="text-white hover:bg-white/10">15 minutes</SelectItem>
                      <SelectItem value="30" className="text-white hover:bg-white/10">30 minutes</SelectItem>
                      <SelectItem value="60" className="text-white hover:bg-white/10">1 hour</SelectItem>
                      <SelectItem value="120" className="text-white hover:bg-white/10">2 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button onClick={saveSettings} disabled={saving} className="w-full bg-white text-black hover:bg-zinc-200">
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Settings
                </Button>
              </CardContent>
            </Card>

            {/* Weekly Availability */}
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Clock className="h-5 w-5" />
                  Weekly Availability
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Add New Time Slot */}
                <div className="p-4 border border-white/10 rounded-lg space-y-4 bg-white/5">
                  <h4 className="font-medium text-white">Add Time Slot</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Select
                      value={newSlot.dayOfWeek?.toString()}
                      onValueChange={(value) => 
                        setNewSlot({ ...newSlot, dayOfWeek: parseInt(value) })
                      }
                    >
                      <SelectTrigger className="bg-zinc-800/50 text-white border-white/10">
                        <SelectValue placeholder="Day" />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900/50 backdrop-blur-md border-white/10">
                        {daysOfWeek.map(day => (
                          <SelectItem key={day.value} value={day.value.toString()} className="text-white hover:bg-white/10">
                            {day.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select
                      value={newSlot.startTime}
                      onValueChange={(value) => 
                        setNewSlot({ ...newSlot, startTime: value })
                      }
                    >
                      <SelectTrigger className="bg-zinc-800/50 text-white border-white/10">
                        <SelectValue placeholder="Start" />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900/50 backdrop-blur-md border-white/10">
                        <ScrollArea className="h-48">
                          {timeSlots.map(time => (
                            <SelectItem key={time.value} value={time.value} className="text-white hover:bg-white/10">
                              {time.label}
                            </SelectItem>
                          ))}
                        </ScrollArea>
                      </SelectContent>
                    </Select>

                    <Select
                      value={newSlot.endTime}
                      onValueChange={(value) => 
                        setNewSlot({ ...newSlot, endTime: value })
                      }
                    >
                      <SelectTrigger className="bg-zinc-800/50 text-white border-white/10">
                        <SelectValue placeholder="End" />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900/50 backdrop-blur-md border-white/10">
                        <ScrollArea className="h-48">
                          {timeSlots.map(time => (
                            <SelectItem key={time.value} value={time.value} className="text-white hover:bg-white/10">
                              {time.label}
                            </SelectItem>
                          ))}
                        </ScrollArea>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={addTimeSlot} size="sm" className="w-full bg-white text-black hover:bg-zinc-200">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Time Slot
                  </Button>
                </div>

                {/* Current Availability */}
                <div className="space-y-3">
                  <h4 className="font-medium text-white">Current Schedule</h4>
                  {availability.length === 0 ? (
                    <p className="text-zinc-400 text-center py-8">
                      No availability set. Add time slots above.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {availability.map((slot, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex items-center justify-between p-3 border border-white/10 rounded-lg bg-white/5"
                        >
                          <div className="flex items-center gap-3">
                            <Badge variant="outline" className="bg-white/10 text-white border-white/10">
                              {daysOfWeek.find(d => d.value === slot.dayOfWeek)?.label}
                            </Badge>
                            <span className="text-sm text-white">
                              {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                            </span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeTimeSlot(index)}
                            className="text-white hover:bg-white/10"
                          >
                            <Trash2 className="h-4 w-4 text-red-400" />
                          </Button>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>

                <Button onClick={saveAvailability} disabled={saving} className="w-full bg-white text-black hover:bg-zinc-200">
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Availability
                </Button>
              </CardContent>
            </Card>

            {/* Blackout Dates */}
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <AlertTriangle className="h-5 w-5" />
                  Time Off & Blackout Dates
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 border border-white/10 rounded-lg space-y-4 bg-white/5">
                  <h4 className="font-medium text-white">Add Blackout Date</h4>
                  <div className="space-y-3">
                    <div>
                      <Label className="text-white">Select Date</Label>
                      {selectedBlackoutDate && (
                        <p className="text-sm text-zinc-400 mb-2">
                          Selected: {selectedBlackoutDate.toLocaleDateString()}
                        </p>
                      )}
                    <Calendar
                      onChange={(value) => {
                        if (value instanceof Date) {
                          setSelectedBlackoutDate(value);
                        } else if (Array.isArray(value) && value[0] instanceof Date) {
                          setSelectedBlackoutDate(value[0]);
                        }
                      }}
                      value={selectedBlackoutDate}
                      minDate={new Date()}
                      className="!w-full !max-w-none"
                      tileClassName={({ date }) => {
                        const isSelected = selectedBlackoutDate && 
                          date.toDateString() === selectedBlackoutDate.toDateString();
                        const isExistingBlackout = blackoutDates.some(bd => 
                          bd.date.toDateString() === date.toDateString()
                        );
                        const isPast = date < new Date();
                        
                        let className = "";
                        
                        if (isSelected) {
                          className += " blackout-selected";
                        } else if (isExistingBlackout) {
                          className += " blackout-existing";
                        } else if (isPast) {
                          className += " blackout-past";
                        }
                        
                        return className;
                      }}
                      tileContent={({ date }) => {
                        const isExistingBlackout = blackoutDates.some(bd => 
                          bd.date.toDateString() === date.toDateString()
                        );
                        
                        if (isExistingBlackout) {
                          return (
                            <div className="text-xs mt-1 text-red-700 font-medium">
                              Blackout
                            </div>
                          );
                        }
                        
                        return null;
                      }}
                    />
                    
                      {/* Blackout Calendar Legend */}
                      <div className="mt-3 p-2 bg-white/5 rounded-lg border border-white/10">
                        <p className="text-xs text-zinc-400 mb-2">Calendar Legend:</p>
                        <div className="flex flex-wrap gap-3 text-xs">
                          <div className="flex items-center gap-1">
                            <div className="w-3 h-3 bg-blue-500 rounded"></div>
                            <span className="text-white">Selected</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className="w-3 h-3 bg-red-500/50 rounded"></div>
                            <span className="text-white">Existing Blackout</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className="w-3 h-3 bg-zinc-700 rounded"></div>
                            <span className="text-white">Past Dates</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="reason" className="text-white">Reason (optional)</Label>
                      <Input
                        id="reason"
                        value={blackoutReason}
                        onChange={(e) => setBlackoutReason(e.target.value)}
                        placeholder="e.g., Vacation, Conference"
                        className="bg-zinc-800/50 text-white border-white/10 placeholder:text-zinc-500"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={addBlackoutDate}
                        disabled={!selectedBlackoutDate}
                        className="flex-1 bg-white text-black hover:bg-zinc-200"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Blackout Date
                      </Button>
                      {selectedBlackoutDate && (
                        <Button
                          variant="outline"
                          onClick={() => setSelectedBlackoutDate(null)}
                          className="px-3 bg-white/10 border-white/10 text-white hover:bg-white/20"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Current Blackout Dates */}
                {blackoutDates.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-white">Upcoming Blackout Dates</h4>
                    <div className="space-y-2">
                      {blackoutDates.map((blackout) => (
                        <div
                          key={blackout.id}
                          className="flex items-center justify-between p-3 border border-white/10 rounded-lg bg-white/5"
                        >
                          <div>
                            <p className="font-medium text-white">
                              {blackout.date.toLocaleDateString()}
                            </p>
                            {blackout.reason && (
                              <p className="text-sm text-zinc-400">
                                {blackout.reason}
                              </p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeBlackoutDate(blackout.id!)}
                            className="text-white hover:bg-white/10"
                          >
                            <X className="h-4 w-4 text-red-400" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Panel: Calendar View */}
          <div className="space-y-6">
            {/* Calendar */}
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-white">
                      <CalendarIcon className="h-5 w-5" />
                      Calendar View
                    </CardTitle>
                    <p className="text-sm text-zinc-400 mt-1">
                      Future dates are disabled - you can only view past and current dates
                    </p>
                    <p className="text-sm text-white font-medium mt-1">
                      Selected: {selectedDate.toLocaleDateString()}
                    </p>
                  </div>
                
                  {/* Year Navigation */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleYearChange(calendarYear - 1)}
                      className="h-8 px-2 bg-white/10 border-white/10 text-white hover:bg-white/20"
                      disabled={calendarYear <= 1900}
                    >
                      {calendarYear - 1}
                    </Button>
                    
                    {showYearInput ? (
                      <div className="flex items-center gap-1">
                        <Input
                          type="number"
                          min="1900"
                          max={new Date().getFullYear()}
                          defaultValue={calendarYear}
                          className="w-20 h-8 text-center text-sm font-medium bg-zinc-800/50 text-white border-white/10"
                          onKeyPress={handleYearInputKeyPress}
                          onBlur={() => setShowYearInput(false)}
                          autoFocus
                          placeholder="Year"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowYearInput(false)}
                          className="h-8 w-8 p-0 text-white hover:bg-white/10"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={toggleYearInput}
                        className="h-8 px-3 font-medium bg-white text-black hover:bg-zinc-200"
                        title="Click to enter year manually"
                      >
                        {calendarYear}
                      </Button>
                    )}
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleYearChange(calendarYear + 1)}
                      className="h-8 px-2 bg-white/10 border-white/10 text-white hover:bg-white/20"
                      disabled={calendarYear >= new Date().getFullYear()}
                    >
                      {calendarYear + 1}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-4 p-3 bg-white/5 rounded-lg border border-white/10">
                  <p className="text-sm text-zinc-400 mb-2">Calendar Legend:</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-blue-500 rounded border-2 border-blue-700"></div>
                      <span className="text-white">Selected Date</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-blue-500/30 border border-blue-500/50 rounded"></div>
                      <span className="text-white">Bookings</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-red-500/30 border border-red-500/50 rounded"></div>
                      <span className="text-white">Blackout</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-zinc-700 border border-zinc-600 rounded"></div>
                      <span className="text-white">Future (disabled)</span>
                    </div>
                  </div>
                </div>
              <Calendar
                onChange={(value) => {
                  if (value instanceof Date) {
                    setSelectedDate(value);
                  } else if (Array.isArray(value) && value[0] instanceof Date) {
                    setSelectedDate(value[0]);
                  }
                }}
                onActiveStartDateChange={({ activeStartDate }) => {
                  if (activeStartDate) {
                    setCalendarYear(activeStartDate.getFullYear());
                  }
                }}
                value={selectedDate}
                activeStartDate={new Date(calendarYear, selectedDate.getMonth(), 1)}
                maxDate={new Date()} // Disable future dates
                tileClassName={({ date }) => {
                  const dayBookings = getDayBookings(date);
                  const isBlackout = isBlackoutDate(date);
                  const isFuture = date > new Date();
                  const isToday = date.toDateString() === new Date().toDateString();
                  const isSelected = date.toDateString() === selectedDate.toDateString();
                  
                  let className = "";
                  
                  // Add explicit color classes with higher specificity
                  if (isFuture) {
                    className += " future-date";
                  } else if (isBlackout) {
                    className += " blackout-date";
                  } else if (dayBookings.length > 0) {
                    className += " booking-date";
                  }
                  
                  if (isToday) {
                    className += " today-date";
                  }
                  
                  // Add selected date indicator (highest priority)
                  if (isSelected) {
                    className += " selected-date";
                  }
                  
                  return className;
                }}
                tileContent={({ date }) => {
                  const dayBookings = getDayBookings(date);
                  const isBlackout = isBlackoutDate(date);
                  const isFuture = date > new Date();
                  
                  if (isFuture) {
                    return (
                      <div className="text-xs mt-1 text-gray-400 font-medium">
                        Future
                      </div>
                    );
                  }
                  
                  if (isBlackout) {
                    return (
                      <div className="text-xs mt-1 text-red-400 font-medium">
                        Unavailable
                      </div>
                    );
                  }
                  
                  if (dayBookings.length > 0) {
                    return (
                      <div className="text-xs mt-1 text-blue-400 font-medium">
                        {dayBookings.length} booking{dayBookings.length > 1 ? 's' : ''}
                      </div>
                    );
                  }
                  return null;
                }}
                className="!w-full !max-w-none"
              />
              </CardContent>
            </Card>

            {/* Selected Date Bookings */}
            <Card className="border border-white/10 bg-zinc-900/50 backdrop-blur-md rounded-3xl">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Users className="h-5 w-5" />
                    {selectedDate.toLocaleDateString()} - Bookings
                  </CardTitle>
                  
                  <Select value={bookingFilter} onValueChange={(value: any) => setBookingFilter(value)}>
                    <SelectTrigger className="w-32 bg-zinc-800/50 text-white border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900/50 backdrop-blur-md border-white/10">
                      <SelectItem value="all" className="text-white hover:bg-white/10">All</SelectItem>
                      <SelectItem value="pending" className="text-white hover:bg-white/10">Pending</SelectItem>
                      <SelectItem value="active" className="text-white hover:bg-white/10">Active</SelectItem>
                      <SelectItem value="completed" className="text-white hover:bg-white/10">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                {(() => {
                  let dayBookings = getDayBookings(selectedDate);
                  const isBlackout = isBlackoutDate(selectedDate);
                  
                  // Apply filter
                  if (bookingFilter !== 'all') {
                    dayBookings = dayBookings.filter(booking => booking.status === bookingFilter.toUpperCase());
                  }
                  
                  if (isBlackout) {
                    const blackout = blackoutDates.find(bd => 
                      bd.date.toDateString() === selectedDate.toDateString()
                    );
                    return (
                      <div className="text-center py-8">
                        <AlertTriangle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                        <p className="text-lg font-medium text-red-400">Blackout Date</p>
                        {blackout?.reason && (
                          <p className="text-sm text-zinc-400 mt-2">
                            {blackout.reason}
                          </p>
                        )}
                      </div>
                    );
                  }
                  
                  if (dayBookings.length === 0) {
                    return (
                      <div className="text-center py-8">
                        <CalendarIcon className="h-12 w-12 text-zinc-400 mx-auto mb-4" />
                        <p className="text-zinc-400">
                          {bookingFilter === 'all' 
                            ? 'No bookings for this date' 
                            : `No ${bookingFilter} bookings for this date`
                          }
                        </p>
                        {bookingFilter === 'all' && !isBlackout && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="mt-4 bg-white/10 border-white/10 text-white hover:bg-white/20"
                            onClick={() => {
                              // TODO: Add new booking functionality
                              toast.info('Add booking functionality coming soon');
                            }}
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Booking
                          </Button>
                        )}
                      </div>
                    );
                  }
                  
                  return (
                    <div className="space-y-3">
                      {dayBookings.map((booking) => (
                        <motion.div
                          key={booking.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-4 border border-white/10 rounded-lg hover:bg-white/5 cursor-pointer bg-white/5"
                          onClick={() => setSelectedBooking(booking)}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium text-white">{booking.title}</h4>
                              <p className="text-sm text-zinc-400">
                                {booking.client.name} • {booking.client.email}
                              </p>
                              <p className="text-sm text-zinc-300">
                                {booking.startTime.toLocaleTimeString([], { 
                                  hour: '2-digit', 
                                  minute: '2-digit' 
                                })} - {booking.endTime.toLocaleTimeString([], { 
                                  hour: '2-digit', 
                                  minute: '2-digit' 
                                })}
                              </p>
                            </div>
                            <Badge 
                              variant={
                                booking.status === 'ACTIVE' ? 'default' :
                                booking.status === 'PENDING' ? 'secondary' :
                                booking.status === 'CANCELED' ? 'destructive' :
                                booking.status === 'COMPLETED' ? 'outline' : 'outline'
                              }
                              className={
                                booking.status === 'ACTIVE' ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' :
                                booking.status === 'PENDING' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' :
                                booking.status === 'CANCELED' ? 'bg-red-500/20 text-red-300 border-red-500/30' :
                                booking.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-white/10 text-white border-white/10'
                              }
                            >
                              {booking.status}
                            </Badge>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Booking Details Modal */}
        <Dialog 
          open={!!selectedBooking} 
          onOpenChange={() => setSelectedBooking(null)}
        >
          <DialogContent className="max-w-md bg-zinc-900/50 backdrop-blur-md border-white/10">
            {selectedBooking && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-white">
                    <CalendarIcon className="h-5 w-5" />
                    {selectedBooking.title}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-zinc-400" />
                    <div>
                      <p className="font-medium text-white">{selectedBooking.client.name}</p>
                      <p className="text-sm text-zinc-400">
                        {selectedBooking.client.email}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-zinc-400" />
                    <div>
                      <p className="text-sm font-medium text-white">
                        {selectedBooking.startTime.toLocaleDateString()}
                      </p>
                      <p className="text-sm text-zinc-400">
                        {selectedBooking.startTime.toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })} - {selectedBooking.endTime.toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </p>
                    </div>
                  </div>

                  {selectedBooking.description && (
                    <div>
                      <Label className="text-sm font-medium text-white">Description</Label>
                      <p className="text-sm text-zinc-400">
                        {selectedBooking.description}
                      </p>
                    </div>
                  )}

                  {selectedBooking.meetingLink && (
                    <div className="flex items-center gap-2">
                      <Video className="h-4 w-4 text-zinc-400" />
                      <a 
                        href={selectedBooking.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline text-sm flex items-center gap-1"
                      >
                        Join Meeting
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}

                  {selectedBooking.notes && (
                    <div>
                      <Label className="text-sm font-medium text-white">Notes</Label>
                      <p className="text-sm text-zinc-400">
                        {selectedBooking.notes}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-zinc-400" />
                    <Badge 
                      variant={
                        selectedBooking.status === 'ACTIVE' ? 'default' :
                        selectedBooking.status === 'PENDING' ? 'secondary' :
                        selectedBooking.status === 'CANCELED' ? 'destructive' :
                        selectedBooking.status === 'COMPLETED' ? 'outline' : 'outline'
                      }
                      className={
                        selectedBooking.status === 'ACTIVE' ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' :
                        selectedBooking.status === 'PENDING' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' :
                        selectedBooking.status === 'CANCELED' ? 'bg-red-500/20 text-red-300 border-red-500/30' :
                        selectedBooking.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-white/10 text-white border-white/10'
                      }
                    >
                      {selectedBooking.status}
                    </Badge>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex gap-2 pt-2 border-t border-white/10">
                    {selectedBooking.status === 'PENDING' && (
                      <>
                        <Button 
                          size="sm" 
                          className="flex-1 bg-white text-black hover:bg-zinc-200"
                          onClick={() => updateBookingStatus(selectedBooking.id, 'ACTIVE')}
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Accept
                        </Button>
                        <Button 
                          size="sm" 
                          variant="destructive" 
                          className="flex-1 bg-red-500/20 text-red-300 border-red-500/30 hover:bg-red-500/30"
                          onClick={() => updateBookingStatus(selectedBooking.id, 'CANCELED')}
                        >
                          <X className="h-4 w-4 mr-2" />
                          Decline
                        </Button>
                      </>
                    )}
                    {selectedBooking.status === 'ACTIVE' && (
                      <>
                        <Button 
                          size="sm" 
                          className="flex-1 bg-white text-black hover:bg-zinc-200"
                          onClick={() => updateBookingStatus(selectedBooking.id, 'COMPLETED')}
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Mark Complete
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="flex-1 bg-white/10 border-white/10 text-white hover:bg-white/20"
                          onClick={() => updateBookingStatus(selectedBooking.id, 'CANCELED')}
                        >
                          <X className="h-4 w-4 mr-2" />
                          Cancel
                        </Button>
                      </>
                    )}
                    {selectedBooking.meetingLink && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1 bg-white/10 border-white/10 text-white hover:bg-white/20"
                        onClick={() => copyToClipboard(selectedBooking.meetingLink!)}
                      >
                        <Copy className="h-4 w-4 mr-2" />
                        Copy Link
                      </Button>
                    )}
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
} 