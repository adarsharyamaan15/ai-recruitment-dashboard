"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter 
} from "@/components/ui/dialog";
import Image from "next/image";
import { 
  Upload, 
  File, 
  FileText, 
  Image as ImageIcon, 
  Archive,
  X,
  Check,
  AlertCircle,
  Loader2
} from "lucide-react";
import { toast } from "sonner";

interface FileUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiverId: string;
  receiverName: string;
  onUpload: (file: File) => Promise<void>;
}

interface FileWithPreview extends File {
  preview?: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const ALLOWED_TYPES = {
  'image/jpeg': { icon: ImageIcon, label: 'JPEG Image' },
  'image/png': { icon: ImageIcon, label: 'PNG Image' },
  'image/gif': { icon: ImageIcon, label: 'GIF Image' },
  'application/pdf': { icon: FileText, label: 'PDF Document' },
  'text/plain': { icon: FileText, label: 'Text File' },
  'application/msword': { icon: FileText, label: 'Word Document' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { icon: FileText, label: 'Word Document' },
  'application/vnd.ms-excel': { icon: FileText, label: 'Excel Spreadsheet' },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { icon: FileText, label: 'Excel Spreadsheet' },
  'application/zip': { icon: Archive, label: 'ZIP Archive' },
  'application/x-zip-compressed': { icon: Archive, label: 'ZIP Archive' },
};

export default function FileUploadModal({
  isOpen,
  onClose,
  receiverId,
  receiverName,
  onUpload,
}: FileUploadModalProps) {
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);
    
    const validFiles: FileWithPreview[] = selectedFiles.map(file => {
      const fileWithPreview: FileWithPreview = Object.assign(file, {
        status: 'pending' as const,
      });

      // Validate file size
      if (file.size > MAX_FILE_SIZE) {
        fileWithPreview.status = 'error';
        fileWithPreview.error = 'File size exceeds 10MB limit';
        return fileWithPreview;
      }

      // Validate file type
      if (!ALLOWED_TYPES[file.type as keyof typeof ALLOWED_TYPES]) {
        fileWithPreview.status = 'error';
        fileWithPreview.error = 'File type not allowed';
        return fileWithPreview;
      }

      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          fileWithPreview.preview = e.target?.result as string;
        };
        reader.readAsDataURL(file);
      }

      return fileWithPreview;
    });

    setFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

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
      return <IconComponent className="h-4 w-4" />;
    }
    return <File className="h-4 w-4" />;
  };

  const handleUpload = async () => {
    const validFiles = files.filter(f => f.status === 'pending');
    
    if (validFiles.length === 0) {
      toast.error('No valid files to upload');
      return;
    }

    setIsUploading(true);

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const file of validFiles) {
        // Update file status to uploading
        setFiles(prev => prev.map(f => 
          f === file ? { ...f, status: 'uploading' as const } : f
        ));

        try {
          await onUpload(file);
          
          // Update file status to success
          setFiles(prev => prev.map(f => 
            f === file ? { ...f, status: 'success' as const } : f
          ));
          successCount++;
        } catch (error) {
          // Update file status to error
          setFiles(prev => prev.map(f => 
            f === file ? { ...f, status: 'error' as const, error: 'Upload failed' } : f
          ));
          errorCount++;
        }
      }

      // Show success/error messages
      if (successCount > 0) {
        toast.success(`Successfully uploaded ${successCount} file${successCount > 1 ? 's' : ''}`);
      }
      
      if (errorCount > 0) {
        toast.error(`Failed to upload ${errorCount} file${errorCount > 1 ? 's' : ''}`);
      }

      // Close modal if at least one file was successfully uploaded
      if (successCount > 0) {
        // Small delay to show success state, then close
        setTimeout(() => {
          setFiles([]);
          onClose();
        }, 500);
      }
    } catch (error) {
      console.error('Error uploading files:', error);
      toast.error('Failed to upload files');
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    if (!isUploading) {
      setFiles([]);
      onClose();
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const droppedFiles = Array.from(event.dataTransfer.files);
    
    if (droppedFiles.length > 0) {
      const fileInput = fileInputRef.current;
      if (fileInput) {
        // Create a new FileList-like object
        const dataTransfer = new DataTransfer();
        droppedFiles.forEach(file => dataTransfer.items.add(file));
        fileInput.files = dataTransfer.files;
        
        // Trigger the change event
        const changeEvent = new Event('change', { bubbles: true });
        fileInput.dispatchEvent(changeEvent);
      }
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-2 border-gray-200 shadow-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-blue-600" />
            Send Files to {receiverName}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* File Upload Area */}
          <div
            className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors"
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Drop files here or click to browse
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Supported formats: Images, PDFs, Documents, Spreadsheets, Archives
            </p>
            <p className="text-xs text-gray-400 mb-4">
              Maximum file size: 10MB per file
            </p>
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
            >
              Choose Files
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              accept=".jpg,.jpeg,.png,.gif,.pdf,.txt,.doc,.docx,.xls,.xlsx,.zip"
            />
          </div>

          {/* File List */}
          {files.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-medium text-gray-900">Selected Files</h4>
              {files.map((file, index) => (
                <Card key={index} className="p-4">
                  <div className="flex items-start gap-3">
                    {/* File Preview/Icon */}
                    <div className="flex-shrink-0">
                      {file.preview ? (
                        <Image
                          src={file.preview}
                          alt={file.name}
                          width={48}
                          height={48}
                          className="h-12 w-12 object-cover rounded-lg"
                        />
                      ) : (
                        <div className="h-12 w-12 bg-gray-100 rounded-lg flex items-center justify-center">
                          {getFileIcon(file.type)}
                        </div>
                      )}
                    </div>

                    {/* File Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {file.name}
                        </p>
                        <Badge
                          variant={
                            file.status === 'success' ? 'default' :
                            file.status === 'error' ? 'destructive' :
                            file.status === 'uploading' ? 'secondary' : 'outline'
                          }
                          className="text-xs"
                        >
                          {file.status === 'success' && <Check className="h-3 w-3 mr-1" />}
                          {file.status === 'error' && <AlertCircle className="h-3 w-3 mr-1" />}
                          {file.status === 'uploading' && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
                          {file.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500">
                        {formatFileSize(file.size)} • {file.type}
                      </p>
                      {file.error && (
                        <p className="text-xs text-red-500 mt-1">{file.error}</p>
                      )}
                    </div>

                    {/* Remove Button */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index)}
                      disabled={file.status === 'uploading'}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isUploading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleUpload}
            disabled={isUploading || files.filter(f => f.status === 'pending').length === 0}
            className="flex items-center gap-2"
          >
            {isUploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Send Files
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
