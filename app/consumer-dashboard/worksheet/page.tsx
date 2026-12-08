"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Download,
  User,
  Calendar,
  Filter,
  Search,
  Loader2,
  Eye,
  Check,
  X,
  CalendarDays,
  File,
  Folder,
  Paperclip,
  Star,
  MessageSquare
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface WorksheetEntry {
  id: string;
  expertId: string;
  expertName: string;
  expertImage?: string;
  projectName: string;
  title: string;
  description: string;
  deliverables: string[];
  attachments: string[];
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  rating?: number;
  feedback?: string;
}

export default function WorksheetPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [worksheets, setWorksheets] = useState<WorksheetEntry[]>([]);
  const [filteredWorksheets, setFilteredWorksheets] = useState<WorksheetEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedExpert, setSelectedExpert] = useState("all");
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    fetchWorksheets();
  }, []);

  const fetchWorksheets = async () => {
    try {
      const response = await fetch("/api/consumer/worksheets");
      if (response.ok) {
        const data = await response.json();
        setWorksheets(data.worksheets || []);
        setFilteredWorksheets(data.worksheets || []);
      }
    } catch (error) {
      console.error("Error fetching worksheets:", error);
      toast.error("Failed to load worksheets");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let filtered = worksheets;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(entry =>
        entry.expertName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        entry.projectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        entry.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        entry.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by status
    if (selectedStatus !== "all") {
      filtered = filtered.filter(entry => entry.status === selectedStatus);
    }

    // Filter by expert
    if (selectedExpert !== "all") {
      filtered = filtered.filter(entry => entry.expertId === selectedExpert);
    }

    // Filter by tab
    if (activeTab === "pending") {
      filtered = filtered.filter(entry => entry.status === 'pending');
    } else if (activeTab === "approved") {
      filtered = filtered.filter(entry => entry.status === 'approved');
    } else if (activeTab === "rejected") {
      filtered = filtered.filter(entry => entry.status === 'rejected');
    }

    setFilteredWorksheets(filtered);
  }, [worksheets, searchTerm, selectedStatus, selectedExpert, activeTab]);

  const handleApprove = async (worksheetId: string) => {
    try {
      const response = await fetch(`/api/consumer/worksheets/${worksheetId}/approve`, {
        method: "POST",
      });

      if (response.ok) {
        toast.success("Worksheet approved successfully");
        fetchWorksheets(); // Refresh the list
      } else {
        toast.error("Failed to approve worksheet");
      }
    } catch (error) {
      console.error("Error approving worksheet:", error);
      toast.error("Failed to approve worksheet");
    }
  };

  const handleReject = async (worksheetId: string) => {
    try {
      const response = await fetch(`/api/consumer/worksheets/${worksheetId}/reject`, {
        method: "POST",
      });

      if (response.ok) {
        toast.success("Worksheet rejected");
        fetchWorksheets(); // Refresh the list
      } else {
        toast.error("Failed to reject worksheet");
      }
    } catch (error) {
      console.error("Error rejecting worksheet:", error);
      toast.error("Failed to reject worksheet");
    }
  };

  const handleDownload = (attachment: string) => {
    // Handle file download
    window.open(attachment, '_blank');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'approved':
        return <CheckCircle className="h-4 w-4" />;
      case 'rejected':
        return <XCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const pendingCount = worksheets.filter(entry => entry.status === 'pending').length;
  const approvedCount = worksheets.filter(entry => entry.status === 'approved').length;
  const totalDeliverables = worksheets.reduce((sum, entry) => sum + entry.deliverables.length, 0);
  const totalAttachments = worksheets.reduce((sum, entry) => sum + entry.attachments.length, 0);

  if (status === "loading" || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-full bg-gradient-to-br from-yellow-500 to-orange-600">
            <FileText className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent">
              Worksheet Management
            </h1>
            <p className="text-lg text-muted-foreground">
              Review and approve work deliverables from your experts
            </p>
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-4 gap-6"
      >
        <Card className="border-2 border-blue-100 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Worksheets</p>
                <p className="text-2xl font-bold text-blue-600">{worksheets.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-green-100 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100">
                <Folder className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Deliverables</p>
                <p className="text-2xl font-bold text-green-600">{totalDeliverables}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-yellow-100 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-yellow-100">
                <AlertCircle className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{pendingCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-emerald-100 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-100">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Approved</p>
                <p className="text-2xl font-bold text-emerald-600">{approvedCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="flex flex-col sm:flex-row gap-4"
      >
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by expert name, project, or title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Select value={selectedStatus} onValueChange={setSelectedStatus}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all">All Worksheets</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-6">
            <AnimatePresence>
              {filteredWorksheets.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-12"
                >
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-yellow-100 to-orange-100 flex items-center justify-center">
                    <FileText className="h-8 w-8 text-yellow-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No worksheet entries found</h3>
                  <p className="text-gray-600 mb-4">
                    {searchTerm || selectedStatus !== "all"
                      ? "Try adjusting your filters or search terms"
                      : "No worksheet entries have been submitted yet"
                    }
                  </p>
                </motion.div>
              ) : (
                <div className="space-y-4">
                  {filteredWorksheets.map((entry, index) => (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="border-2 border-gray-100 shadow-lg hover:shadow-xl transition-all duration-300">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-4">
                              <Avatar className="h-12 w-12 border-2 border-yellow-200">
                                <AvatarImage src={entry.expertImage} />
                                <AvatarFallback className="bg-gradient-to-br from-yellow-500 to-orange-600 text-white font-semibold">
                                  {entry.expertName.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <h3 className="font-semibold text-gray-900">{entry.expertName}</h3>
                                  <Badge className={getStatusColor(entry.status)}>
                                    <div className="flex items-center gap-1">
                                      {getStatusIcon(entry.status)}
                                      <span className="capitalize">{entry.status}</span>
                                    </div>
                                  </Badge>
                                  {entry.rating && (
                                    <div className="flex items-center gap-1">
                                      <Star className="h-4 w-4 text-yellow-500 fill-current" />
                                      <span className="text-sm font-medium">{entry.rating}</span>
                                    </div>
                                  )}
                                </div>
                                <p className="text-sm font-medium text-gray-700 mb-1">{entry.projectName}</p>
                                <h4 className="text-lg font-semibold text-gray-900 mb-2">{entry.title}</h4>
                                <p className="text-sm text-gray-600 mb-3">{entry.description}</p>
                                
                                {/* Deliverables */}
                                {entry.deliverables.length > 0 && (
                                  <div className="mb-3">
                                    <p className="text-sm font-medium text-gray-700 mb-2">Deliverables:</p>
                                    <div className="flex flex-wrap gap-2">
                                      {entry.deliverables.map((deliverable, idx) => (
                                        <Badge key={idx} variant="secondary" className="text-xs">
                                          {deliverable}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Attachments */}
                                {entry.attachments.length > 0 && (
                                  <div className="mb-3">
                                    <p className="text-sm font-medium text-gray-700 mb-2">Attachments:</p>
                                    <div className="flex flex-wrap gap-2">
                                      {entry.attachments.map((attachment, idx) => (
                                        <Button
                                          key={idx}
                                          size="sm"
                                          variant="outline"
                                          className="text-xs"
                                          onClick={() => handleDownload(attachment)}
                                        >
                                          <Paperclip className="h-3 w-3 mr-1" />
                                          Download {idx + 1}
                                        </Button>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                <div className="flex items-center gap-6 text-sm text-gray-500">
                                  <span className="flex items-center gap-1">
                                    <CalendarDays className="h-3 w-3" />
                                    {new Date(entry.submittedAt).toLocaleDateString()}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <File className="h-3 w-3" />
                                    {entry.deliverables.length} deliverables
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Paperclip className="h-3 w-3" />
                                    {entry.attachments.length} files
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col gap-2">
                              {entry.status === 'pending' && (
                                <>
                                  <Button
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                    onClick={() => handleApprove(entry.id)}
                                  >
                                    <Check className="h-3 w-3 mr-1" />
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="border-red-200 text-red-600 hover:bg-red-50"
                                    onClick={() => handleReject(entry.id)}
                                  >
                                    <X className="h-3 w-3 mr-1" />
                                    Reject
                                  </Button>
                                </>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex-1"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View Details
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex-1"
                              >
                                <MessageSquare className="h-3 w-3 mr-1" />
                                Contact Expert
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  );
} 