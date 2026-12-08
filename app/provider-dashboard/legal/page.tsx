"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, CheckCircle } from "lucide-react";

interface LegalDocument {
  id: string;
  title: string;
  description: string;
  lastUpdated: string;
  status: "SIGNED" | "PENDING" | "EXPIRED";
  downloadUrl?: string;
}

const legalDocuments: LegalDocument[] = [
  {
    id: "1",
    title: "Service Provider Agreement",
    description: "Terms and conditions for service providers on our platform",
    lastUpdated: "2024-03-15",
    status: "SIGNED",
    downloadUrl: "/legal/provider-agreement.pdf",
  },
  {
    id: "2",
    title: "Privacy Policy",
    description: "How we handle and protect your personal information",
    lastUpdated: "2024-03-10",
    status: "SIGNED",
    downloadUrl: "/legal/privacy-policy.pdf",
  },
  {
    id: "3",
    title: "Terms of Service",
    description: "General terms and conditions for using our platform",
    lastUpdated: "2024-03-01",
    status: "SIGNED",
    downloadUrl: "/legal/terms-of-service.pdf",
  },
  {
    id: "4",
    title: "Data Processing Agreement",
    description: "Agreement for handling client data",
    lastUpdated: "2024-02-28",
    status: "PENDING",
  },
];

export default function LegalPage() {
  return (
    <div className="space-y-6 pt-16 md:pt-0">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Legal Documents</h1>
        <p className="text-muted-foreground">
          View and manage your legal agreements and documents
        </p>
      </div>

      <div className="grid gap-6">
        {legalDocuments.map((doc) => (
          <Card key={doc.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  {doc.title}
                </CardTitle>
                <div className="flex items-center gap-2">
                  {doc.status === "SIGNED" && (
                    <span className="flex items-center gap-1 text-sm text-green-600">
                      <CheckCircle className="h-4 w-4" />
                      Signed
                    </span>
                  )}
                  {doc.status === "PENDING" && (
                    <span className="text-sm text-yellow-600">Pending</span>
                  )}
                  {doc.status === "EXPIRED" && (
                    <span className="text-sm text-red-600">Expired</span>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {doc.description}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Last updated: {new Date(doc.lastUpdated).toLocaleDateString()}
                  </span>
                  <div className="flex gap-2">
                    {doc.downloadUrl && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={doc.downloadUrl} download>
                          <Download className="mr-2 h-4 w-4" />
                          Download
                        </a>
                      </Button>
                    )}
                    {doc.status === "PENDING" && (
                      <Button size="sm">Review & Sign</Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
} 