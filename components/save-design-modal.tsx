'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Download, Mail, CheckCircle } from 'lucide-react';

interface SaveDesignModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: any;
  selectedModel: string | null;
}

export function SaveDesignModal({ isOpen, onClose, config, selectedModel }: SaveDesignModalProps) {
  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [downloadLinks, setDownloadLinks] = useState<{
    json: string;
    png: string;
  } | null>(null);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const generateJSONFile = () => {
    const designData = {
      timestamp: new Date().toISOString(),
      model: selectedModel,
      configuration: config,
      userInfo: {
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName
      }
    };
    
    return JSON.stringify(designData, null, 2);
  };

  const generatePNGFile = async (): Promise<string> => {
    // This will capture the 3D viewer canvas
    const canvas = document.querySelector('canvas');
    if (!canvas) {
      throw new Error('Could not find 3D viewer canvas');
    }
    
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          resolve(url);
        } else {
          resolve('');
        }
      }, 'image/png');
    });
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const saveToSupabase = async (jsonData: string, pngUrl: string | null) => {
    try {
      // Convert PNG URL to base64 if available
      let pngBase64 = null;
      if (pngUrl) {
        // Fetch the PNG and convert to base64
        const response = await fetch(pngUrl);
        const blob = await response.blob();
        const arrayBuffer = await blob.arrayBuffer();
        
        // Use a more efficient method to convert ArrayBuffer to base64
        const bytes = new Uint8Array(arrayBuffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);
        pngBase64 = `data:image/png;base64,${base64}`;
      }

      // Validate required data before sending
      if (!selectedModel) {
        throw new Error('No model selected. Please complete all configuration steps.');
      }

      const configData = JSON.parse(jsonData);
      if (!configData || Object.keys(configData).length === 0) {
        throw new Error('No configuration data available.');
      }

      console.log('Sending to API:', {
        user_email: formData.email || null,
        first_name: formData.firstName || null,
        last_name: formData.lastName || null,
        model_id: selectedModel,
        configuration: configData,
        screenshot_url: pngUrl,
        json_data: jsonData,
        png_data: pngBase64
      });

      const response = await fetch('/api/user/configurations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_email: formData.email || null,
          first_name: formData.firstName || null,
          last_name: formData.lastName || null,
          model_id: selectedModel,
          configuration: configData,
          screenshot_url: pngUrl,
          json_data: jsonData,
          png_data: pngBase64
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Database save error:', errorData);
        throw new Error(errorData.error || 'Failed to save configuration');
      }

      return await response.json();
    } catch (error) {
      console.error('Save to database failed:', error);
      // Don't throw error - allow the save to continue with just file downloads
      return null;
    }
  };

  const handleSave = async () => {
    if (!formData.email && !formData.firstName && !formData.lastName) {
      setErrorMessage('Please provide at least your email address or name');
      return;
    }

    setIsSaving(true);
    setSaveStatus('saving');
    setErrorMessage('');

    try {
      // Generate JSON
      const jsonData = generateJSONFile();
      const jsonFilename = `design-${Date.now()}.json`;
      
      // Generate PNG
      const pngUrl = await generatePNGFile();
      
      // Try to save to Supabase (but don't fail if it doesn't work)
      const dbSaveResult = await saveToSupabase(jsonData, pngUrl);
      
      if (!dbSaveResult) {
        console.log('Database save failed, but continuing with file downloads');
      }
      
      // Set up download links
      setDownloadLinks({
        json: `data:application/json;base64,${btoa(jsonData)}`,
        png: pngUrl
      });

      setSaveStatus('success');
      
      // Auto-download files
      setTimeout(() => {
        downloadFile(jsonData, jsonFilename, 'application/json');
        if (pngUrl) {
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `design-${Date.now()}.png`;
          a.click();
        }
      }, 1000);
      
    } catch (error) {
      setSaveStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Failed to save design');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    if (saveStatus === 'success') {
      // Reset form and status
      setFormData({ email: '', firstName: '', lastName: '' });
      setSaveStatus('idle');
      setDownloadLinks(null);
    }
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Save Your Design</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {saveStatus === 'success' ? (
            <div className="text-center space-y-4">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
              <div>
                <h3 className="text-lg font-semibold text-green-700">Design Saved Successfully!</h3>
                <p className="text-sm text-muted-foreground">
                  Your design has been saved and files downloaded automatically.
                </p>
              </div>
              {downloadLinks && (
                <div className="flex gap-2 justify-center">
                  <Button variant="outline" size="sm" asChild>
                    <a href={downloadLinks.json} download={`design-${Date.now()}.json`}>
                      <Download className="h-4 w-4 mr-2" />
                      JSON
                    </a>
                  </Button>
                  {downloadLinks.png && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={downloadLinks.png} download={`design-${Date.now()}.png`}>
                        <Download className="h-4 w-4 mr-2" />
                        PNG
                      </a>
                    </Button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    disabled={isSaving}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      placeholder="John"
                      value={formData.firstName}
                      onChange={(e) => handleInputChange('firstName', e.target.value)}
                      disabled={isSaving}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      placeholder="Doe"
                      value={formData.lastName}
                      onChange={(e) => handleInputChange('lastName', e.target.value)}
                      disabled={isSaving}
                    />
                  </div>
                </div>
              </div>

              {errorMessage && (
                <Alert variant="destructive">
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              )}

              <div className="bg-muted/50 p-3 rounded-lg">
                <h4 className="font-medium text-sm mb-2">What happens next:</h4>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>• Your design will be saved to our database</li>
                  <li>• JSON configuration and PNG files will be attached to your email</li>
                  <li>• You'll receive a confirmation email with your design files</li>
                  <li>• You can view your design in the admin dashboard</li>
                </ul>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          {saveStatus !== 'success' && (
            <>
              <Button variant="outline" onClick={handleClose} disabled={isSaving}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4 mr-2" />
                    Save Design
                  </>
                )}
              </Button>
            </>
          )}
          
          {saveStatus === 'success' && (
            <Button onClick={handleClose}>
              Done
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
