"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { 
  File, 
  FileText, 
  Image as ImageIcon, 
  Archive,
  Download,
  ExternalLink,
  Eye
} from "lucide-react";

interface FileMessageProps {
  file: {
    id: string;
    fileName: string;
    fileUrl: string;
    fileSize: number;
    fileType: string;
    createdAt: string;
  };
  isOwnMessage: boolean;
}

const ALLOWED_TYPES = {
  'image/jpeg': { icon: ImageIcon, label: 'JPEG Image', color: 'text-green-600' },
  'image/png': { icon: ImageIcon, label: 'PNG Image', color: 'text-green-600' },
  'image/gif': { icon: ImageIcon, label: 'GIF Image', color: 'text-green-600' },
  'application/pdf': { icon: FileText, label: 'PDF Document', color: 'text-red-600' },
  'text/plain': { icon: FileText, label: 'Text File', color: 'text-blue-600' },
  'application/msword': { icon: FileText, label: 'Word Document', color: 'text-blue-600' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { icon: FileText, label: 'Word Document', color: 'text-blue-600' },
  'application/vnd.ms-excel': { icon: FileText, label: 'Excel Spreadsheet', color: 'text-green-600' },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { icon: FileText, label: 'Excel Spreadsheet', color: 'text-green-600' },
  'application/zip': { icon: Archive, label: 'ZIP Archive', color: 'text-purple-600' },
  'application/x-zip-compressed': { icon: Archive, label: 'ZIP Archive', color: 'text-purple-600' },
};

export default function FileMessage({
  file,
  isOwnMessage,
}: FileMessageProps) {
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileType: string) => {
    const typeInfo = ALLOWED_TYPES[fileType as keyof typeof ALLOWED_TYPES];
    if (typeInfo) {
      const IconComponent = typeInfo.icon;
      return <IconComponent className="h-5 w-5 text-white" />;
    }
    return <File className="h-5 w-5 text-white" />;
  };

  const getFileLabel = (fileType: string) => {
    const typeInfo = ALLOWED_TYPES[fileType as keyof typeof ALLOWED_TYPES];
    return typeInfo ? typeInfo.label : 'File';
  };

  const handleDownload = async () => {
    try {
      // Use API endpoint to download file
      const response = await fetch(`/api/chat-files/${file.id}`);
      if (!response.ok) {
        throw new Error('Failed to download file');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading file:', error);
      // Fallback to direct URL if API fails
      const link = document.createElement('a');
      link.href = `/api/chat-files/${file.id}`;
      link.download = file.fileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handlePreview = () => {
    // Use API endpoint to preview file
    window.open(`/api/chat-files/${file.id}`, '_blank');
  };

  const isImage = file.fileType.startsWith('image/');
  const isPreviewable = isImage || file.fileType === 'application/pdf' || file.fileType === 'text/plain';

  return (
    <div className={`w-full flex ${isOwnMessage ? 'justify-end' : 'justify-start'} mb-1`}>
      <div className={`max-w-[85%] sm:max-w-[70%] flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'}`}>
        {/* Sender label - always visible on mobile */}
        <div className={`text-[10px] sm:text-xs mb-0.5 px-2 ${isOwnMessage ? 'text-right' : 'text-left'} text-zinc-400`}>
          {isOwnMessage ? 'You' : 'Expert'}
        </div>
        
        {/* File message card with iMessage-style design */}
        <Card className={`w-full border ${
          isOwnMessage 
            ? 'border-blue-300/40 bg-blue-400/30 text-white' 
            : 'border-white/10 bg-zinc-800/50 text-white'
        } shadow-sm rounded-2xl ${isOwnMessage ? 'rounded-br-sm' : 'rounded-bl-sm'}`}>
          <CardContent className="p-2.5 sm:p-3">
            <div className="flex items-start gap-2 sm:gap-3">
              {/* File Icon */}
              <div className="flex-shrink-0">
                {isImage ? (
                  <>
                    <Image
                      src={`/api/chat-files/${file.id}`}
                      alt={file.fileName}
                      width={40}
                      height={40}
                      className="h-10 w-10 sm:h-12 sm:w-12 object-cover rounded-lg border border-white/10"
                      onError={(e) => {
                        // Fallback to icon if image fails to load
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        target.nextElementSibling?.classList.remove('hidden');
                      }}
                    />
                    <div className="h-10 w-10 sm:h-12 sm:w-12 bg-white/10 rounded-lg flex items-center justify-center hidden border border-white/10">
                      {getFileIcon(file.fileType)}
                    </div>
                  </>
                ) : (
                  <div className="h-10 w-10 sm:h-12 sm:w-12 bg-white/10 rounded-lg flex items-center justify-center border border-white/10">
                    {getFileIcon(file.fileType)}
                  </div>
                )}
              </div>

              {/* File Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1 flex-wrap">
                  <p className="text-xs sm:text-sm font-medium truncate text-white">
                    {file.fileName}
                  </p>
                  <Badge variant="outline" className="text-[10px] sm:text-xs px-1.5 py-0 h-4 sm:h-5 bg-white/10 border-white/10 text-white">
                    {getFileLabel(file.fileType)}
                  </Badge>
                </div>
                <p className={`text-[10px] sm:text-xs mb-1.5 sm:mb-2 ${
                  isOwnMessage ? 'text-blue-200' : 'text-zinc-400'
                }`}>
                  {formatFileSize(file.fileSize)}
                </p>

                {/* Action Buttons */}
                <div className="flex gap-1.5 sm:gap-2 flex-wrap">
                  {isPreviewable && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handlePreview}
                      className={`flex items-center gap-1 text-[10px] sm:text-xs h-6 sm:h-7 px-2 ${
                        isOwnMessage 
                          ? 'border-blue-300/40 bg-blue-400/30 hover:bg-blue-400/40 text-white' 
                          : 'border-white/10 bg-white/10 hover:bg-white/20 text-white'
                      }`}
                    >
                      <Eye className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                      <span className="hidden sm:inline">Preview</span>
                      <span className="sm:hidden">View</span>
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleDownload}
                    className={`flex items-center gap-1 text-[10px] sm:text-xs h-6 sm:h-7 px-2 ${
                      isOwnMessage 
                        ? 'border-white/20 bg-white hover:bg-zinc-100 text-black' 
                        : 'border-white/10 bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    <Download className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    <span className="hidden sm:inline">Download</span>
                    <span className="sm:hidden">Save</span>
                  </Button>
                </div>
              </div>
            </div>

            {/* Timestamp */}
            <div className={`text-[10px] sm:text-xs mt-2 pt-1.5 border-t ${
              isOwnMessage 
                ? 'text-blue-100 border-blue-300/40' 
                : 'text-zinc-400 border-white/10'
            }`}>
              {new Date(file.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
