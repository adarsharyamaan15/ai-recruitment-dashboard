"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { X, Plus } from "lucide-react";

interface ProjectEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (projectData: any) => void;
  initialData?: any;
  expertId?: string;
}

export default function ProjectEditModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  expertId
}: ProjectEditModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    primaryGoals: '',
    targetAudience: '',
    techStack: '',
    constraints: '',
    links: '',
    companyName: '',
    companyRole: '',
    companyWebsite: '',
    companyStage: '',
    serviceType: '',
    startDate: '',
    endDate: '',
    budget: '',
    domains: [] as string[],
    roles: [] as string[],
    skills: [] as string[],
  });

  const [newDomain, setNewDomain] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || '',
        description: initialData.description || initialData.projectDescription || '',
        primaryGoals: initialData.primaryGoals || '',
        targetAudience: initialData.targetAudience || '',
        techStack: initialData.techStack || '',
        constraints: initialData.constraints || '',
        links: initialData.links || '',
        companyName: initialData.companyName || '',
        companyRole: initialData.companyRole || '',
        companyWebsite: initialData.companyWebsite || '',
        companyStage: initialData.companyStage || '',
        serviceType: initialData.serviceType || '',
        startDate: initialData.startDate ? new Date(initialData.startDate).toISOString().split('T')[0] : '',
        endDate: initialData.endDate ? new Date(initialData.endDate).toISOString().split('T')[0] : '',
        budget: initialData.budget || '',
        domains: Array.isArray(initialData.domains) ? initialData.domains : [],
        roles: Array.isArray(initialData.roles) ? initialData.roles : [],
        skills: Array.isArray(initialData.skills) ? initialData.skills : [],
      });
    }
  }, [initialData]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addItem = (type: 'domains' | 'roles' | 'skills') => {
    const newItem = type === 'domains' ? newDomain : type === 'roles' ? newRole : newSkill;
    if (newItem.trim()) {
      setFormData(prev => ({
        ...prev,
        [type]: [...prev[type], newItem.trim()]
      }));
      if (type === 'domains') setNewDomain('');
      if (type === 'roles') setNewRole('');
      if (type === 'skills') setNewSkill('');
    }
  };

  const removeItem = (type: 'domains' | 'roles' | 'skills', index: number) => {
    setFormData(prev => ({
      ...prev,
      [type]: prev[type].filter((_, i) => i !== index)
    }));
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error('Error saving project:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white/95 backdrop-blur-sm border border-white/20 shadow-2xl">
        <DialogHeader>
          <DialogTitle>Edit Project Details</DialogTitle>
          <DialogDescription>
            Update your project information and requirements.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Basic Information</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title">Project Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  placeholder="Enter project title"
                />
              </div>
              
              <div>
                <Label htmlFor="budget">Budget Range</Label>
                <Input
                  id="budget"
                  value={formData.budget}
                  onChange={(e) => handleInputChange('budget', e.target.value)}
                  placeholder="e.g., $5,000 - $10,000"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="description">Project Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Describe your project in detail..."
                rows={4}
              />
            </div>

            <div>
              <Label htmlFor="primaryGoals">Primary Goals</Label>
              <Textarea
                id="primaryGoals"
                value={formData.primaryGoals}
                onChange={(e) => handleInputChange('primaryGoals', e.target.value)}
                placeholder="What are your main objectives?"
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="targetAudience">Target Audience</Label>
              <Textarea
                id="targetAudience"
                value={formData.targetAudience}
                onChange={(e) => handleInputChange('targetAudience', e.target.value)}
                placeholder="Who is your target audience?"
                rows={2}
              />
            </div>
          </div>

          {/* Technical Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Technical Details</h3>
            
            <div>
              <Label htmlFor="techStack">Tech Stack</Label>
              <Input
                id="techStack"
                value={formData.techStack}
                onChange={(e) => handleInputChange('techStack', e.target.value)}
                placeholder="e.g., React, Node.js, PostgreSQL"
              />
            </div>

            <div>
              <Label htmlFor="constraints">Constraints & Requirements</Label>
              <Textarea
                id="constraints"
                value={formData.constraints}
                onChange={(e) => handleInputChange('constraints', e.target.value)}
                placeholder="Any specific requirements or constraints..."
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="links">Project Links</Label>
              <Textarea
                id="links"
                value={formData.links}
                onChange={(e) => handleInputChange('links', e.target.value)}
                placeholder="Relevant links (one per line)"
                rows={2}
              />
            </div>
          </div>

          {/* Domains, Roles, Skills */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Requirements</h3>
            
            {/* Domains */}
            <div>
              <Label>Domains of Interest</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  placeholder="Add domain"
                  onKeyPress={(e) => e.key === 'Enter' && addItem('domains')}
                />
                <Button type="button" onClick={() => addItem('domains')} size="sm">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.domains.map((domain, index) => (
                  <Badge key={index} variant="secondary" className="flex items-center gap-1">
                    {domain}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => removeItem('domains', index)}
                    />
                  </Badge>
                ))}
              </div>
            </div>

            {/* Roles */}
            <div>
              <Label>Roles Needed</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  placeholder="Add role"
                  onKeyPress={(e) => e.key === 'Enter' && addItem('roles')}
                />
                <Button type="button" onClick={() => addItem('roles')} size="sm">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.roles.map((role, index) => (
                  <Badge key={index} variant="outline" className="flex items-center gap-1">
                    {role}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => removeItem('roles', index)}
                    />
                  </Badge>
                ))}
              </div>
            </div>

            {/* Skills */}
            <div>
              <Label>Required Skills</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="Add skill"
                  onKeyPress={(e) => e.key === 'Enter' && addItem('skills')}
                />
                <Button type="button" onClick={() => addItem('skills')} size="sm">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.skills.map((skill, index) => (
                  <Badge key={index} variant="secondary" className="flex items-center gap-1">
                    {skill}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => removeItem('skills', index)}
                    />
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Company Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Company Information</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="companyName">Company Name</Label>
                <Input
                  id="companyName"
                  value={formData.companyName}
                  onChange={(e) => handleInputChange('companyName', e.target.value)}
                  placeholder="Your company name"
                />
              </div>
              
              <div>
                <Label htmlFor="companyRole">Your Role</Label>
                <Input
                  id="companyRole"
                  value={formData.companyRole}
                  onChange={(e) => handleInputChange('companyRole', e.target.value)}
                  placeholder="e.g., CEO, Product Manager"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="companyWebsite">Company Website</Label>
                <Input
                  id="companyWebsite"
                  value={formData.companyWebsite}
                  onChange={(e) => handleInputChange('companyWebsite', e.target.value)}
                  placeholder="https://yourcompany.com"
                />
              </div>
              
              <div>
                <Label htmlFor="companyStage">Company Stage</Label>
                <Input
                  id="companyStage"
                  value={formData.companyStage}
                  onChange={(e) => handleInputChange('companyStage', e.target.value)}
                  placeholder="e.g., Startup, Enterprise"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="serviceType">Service Type</Label>
              <Input
                id="serviceType"
                value={formData.serviceType}
                onChange={(e) => handleInputChange('serviceType', e.target.value)}
                placeholder="e.g., Consulting, Development"
              />
            </div>
          </div>

          {/* Timeline */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Timeline</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => handleInputChange('startDate', e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="endDate">End Date</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => handleInputChange('endDate', e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
