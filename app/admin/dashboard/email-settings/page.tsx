'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ColorPicker } from '@/components/color-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Mail,
  Settings,
  TestTube,
  Save,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  Info,
  Edit,
  Palette,
  Upload,
  Image,
  Phone,
  Building2,
} from 'lucide-react';

interface EmailSettings {
  smtp_host: string;
  smtp_port: string;
  smtp_user: string;
  smtp_pass: string;
  smtp_from: string;
  app_url: string;
  // Branding settings
  company_name: string;
  company_logo_url: string;
  primary_color: string;
  secondary_color: string;
  footer_text: string;
  support_email: string;
  support_phone: string;
  order_email_subject: string;
  design_save_email_subject: string;
}

type StatusMessage = {
  success: boolean;
  message: string;
};

export default function EmailSettingsPage() {
  const [settings, setSettings] = useState<EmailSettings>({
    smtp_host: '',
    smtp_port: '587',
    smtp_user: '',
    smtp_pass: '',
    smtp_from: '',
    app_url: 'http://localhost:3000',
    // Branding defaults
    company_name: 'Garment Configurator',
    company_logo_url: '',
    primary_color: '#8B5CF6',
    secondary_color: '#EC4899',
    footer_text: 'Thank you for using our service. Need help? Contact our support team.',
    support_email: '',
    support_phone: '',
    order_email_subject: 'Order Confirmation #{{orderId}}',
    design_save_email_subject: 'Your Garment Design Has Been Saved!',
  });

  const [activeTab, setActiveTab] = useState('settings');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testResult, setTestResult] = useState<StatusMessage | null>(null);
  const [saveStatus, setSaveStatus] = useState<StatusMessage | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [hasStoredSmtpPassword, setHasStoredSmtpPassword] = useState(false);
  const [loadNotice, setLoadNotice] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const applySettingsData = (data: Partial<EmailSettings>) => {
    setSettings((prev) => ({
      ...prev,
      smtp_host: data.smtp_host ?? '',
      smtp_port: String(data.smtp_port ?? '587'),
      smtp_user: data.smtp_user ?? '',
      smtp_pass: '',
      smtp_from: data.smtp_from ?? '',
      app_url: data.app_url ?? 'http://localhost:3000',
      company_name: data.company_name ?? 'Garment Configurator',
      company_logo_url: data.company_logo_url ?? '',
      primary_color: data.primary_color ?? '#8B5CF6',
      secondary_color: data.secondary_color ?? '#EC4899',
      footer_text:
        data.footer_text ??
        'Thank you for using our service. Need help? Contact our support team.',
      support_email: data.support_email ?? '',
      support_phone: data.support_phone ?? '',
      order_email_subject: data.order_email_subject ?? 'Order Confirmation #{{orderId}}',
      design_save_email_subject:
        data.design_save_email_subject ?? 'Your Garment Design Has Been Saved!',
    }));
  };

  useEffect(() => {
    // Load settings from API
    const loadSettings = async () => {
      try {
        const response = await fetch('/api/admin/email-settings');
        const data = await response.json().catch(() => null);

        if (!response.ok || !data?.success || !data.data) {
          console.error('Failed to load email settings:', {
            status: response.status,
            data,
          });
          setSaveStatus({
            success: false,
            message: data?.error || data?.message || 'Failed to load email settings',
          });
          return;
        }

        applySettingsData(data.data);
        setHasStoredSmtpPassword(Boolean(data.meta?.hasStoredPassword));
        setLoadNotice(data.note || null);
      } catch (error) {
        console.error('Failed to load email settings:', error);
        setSaveStatus({ success: false, message: 'Failed to load email settings' });
      }
    };
    void loadSettings();
  }, []);

  const handleSave = async () => {
    setIsLoading(true);
    setSaveStatus(null);

    try {
      const response = await fetch('/api/admin/email-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        console.error('Email settings save failed:', {
          status: response.status,
          result,
        });
        setSaveStatus({
          success: false,
          message: result?.error || result?.message || 'Failed to save settings',
        });
        return;
      }

      if (result.data) {
        applySettingsData(result.data);
      } else {
        setSettings((prev) => ({ ...prev, smtp_pass: '' }));
      }

      setHasStoredSmtpPassword(Boolean(result.meta?.hasStoredPassword) || Boolean(settings.smtp_pass));
      setLoadNotice(result.note || null);
      setSaveStatus({
        success: true,
        message: result.message || 'Email settings saved successfully!',
      });
    } catch (error) {
      console.error('Email settings save request failed:', error);
      setSaveStatus({ success: false, message: 'Network error occurred' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmail) {
      setTestResult({ success: false, message: 'Please enter a test email address' });
      return;
    }
    setIsTesting(true);
    setTestResult(null);

    try {
      const response = await fetch('/api/admin/email-settings/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...settings, test_email: testEmail }),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        console.error('Email settings test failed:', {
          status: response.status,
          result,
        });
        setTestResult({
          success: false,
          message: result?.error || result?.message || 'Failed to send test email',
        });
        return;
      }

      setTestResult({
        success: true,
        message: result.message || 'Test email sent successfully!',
      });
    } catch (error) {
      console.error('Email settings test request failed:', error);
      setTestResult({ success: false, message: 'Failed to send test email' });
    } finally {
      setIsTesting(false);
    }
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setSaveStatus({ success: false, message: 'Please select an image file' });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setSaveStatus({ success: false, message: 'Image must be less than 2MB' });
      return;
    }

    setIsUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('logo', file);

      const response = await fetch('/api/admin/email-settings/logo', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json().catch(() => null);
      if (response.ok && result?.url) {
        setSettings(prev => ({ ...prev, company_logo_url: result.url }));
        setSaveStatus({
          success: true,
          message: result.message || 'Logo uploaded successfully!',
        });
      } else {
        console.error('Logo upload failed:', {
          status: response.status,
          result,
        });
        setSaveStatus({
          success: false,
          message: result?.error || result?.message || 'Failed to upload logo',
        });
      }
    } catch (error) {
      console.error('Logo upload request failed:', error);
      setSaveStatus({ success: false, message: 'Failed to upload logo' });
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleLogoClear = () => {
    setSettings((prev) => ({ ...prev, company_logo_url: '' }));
    setSaveStatus({
      success: true,
      message: 'Logo removed from the draft. Save settings to persist this change.',
    });
  };

  const loadPreset = (provider: string) => {
    const presets = {
      gmail: {
        ...settings,
        smtp_host: 'smtp.gmail.com',
        smtp_port: '587',
        smtp_user: '',
        smtp_pass: '',
        smtp_from: `"${settings.company_name}" <your-email@gmail.com>`,
      },
    };

    if (presets[provider as keyof typeof presets]) {
      setSettings(presets[provider as keyof typeof presets]);
      setSaveStatus({
        success: true,
        message: `${provider.charAt(0).toUpperCase() + provider.slice(1)} preset loaded`,
      });
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Email Settings</h1>
          <p className="text-muted-foreground">
            Configure SMTP settings and brand customization for email notifications
          </p>
        </div>
        <Badge variant="outline" className="flex items-center gap-2">
          <Mail className="w-4 h-4" />
          Email Configuration
        </Badge>
      </div>

      {loadNotice && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>{loadNotice}</AlertDescription>
        </Alert>
      )}

      {saveStatus && (
        <Alert className={saveStatus.success ? 'border-green-500' : 'border-red-500'}>
          {saveStatus.success ? (
            <CheckCircle className="h-4 w-4 text-green-500" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-500" />
          )}
          <AlertDescription>{saveStatus.message}</AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            SMTP Settings
          </TabsTrigger>
          <TabsTrigger value="branding" className="flex items-center gap-2">
            <Palette className="w-4 h-4" />
            Branding
          </TabsTrigger>
          <TabsTrigger value="test" className="flex items-center gap-2">
            <TestTube className="w-4 h-4" />
            Test Email
          </TabsTrigger>
          <TabsTrigger value="presets" className="flex items-center gap-2">
            <Info className="w-4 h-4" />
            Gmail Setup
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-6">
          <Alert>
            <Mail className="h-4 w-4" />
            <AlertDescription>
              To receive new <strong>Create</strong> order alerts on your phone, open the{' '}
              <button
                type="button"
                className="font-medium underline"
                onClick={() => setActiveTab('branding')}
              >
                Branding
              </button>{' '}
              tab and set <strong>Support &amp; Order Notification Email</strong>.
            </AlertDescription>
          </Alert>

          {/* Current Configuration Display */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="w-5 h-5" />
                Current Configuration
              </CardTitle>
              <CardDescription>Read-only view of your current email settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">SMTP Host</Label>
                  <div className="p-2 bg-muted rounded-md font-mono text-sm">
                    {settings.smtp_host || 'Not configured'}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">SMTP Port</Label>
                  <div className="p-2 bg-muted rounded-md font-mono text-sm">
                    {settings.smtp_port || '587'}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">SMTP Username</Label>
                  <div className="p-2 bg-muted rounded-md font-mono text-sm">
                    {settings.smtp_user || 'Not configured'}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">From Address</Label>
                  <div className="p-2 bg-muted rounded-md font-mono text-sm">
                    {settings.smtp_from || 'Not configured'}
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">Application URL</Label>
                <div className="p-2 bg-muted rounded-md font-mono text-sm">
                  {settings.app_url || 'http://localhost:3000'}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Edit Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Edit className="w-5 h-5" />
                Update Configuration
              </CardTitle>
              <CardDescription>Modify your SMTP email server settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtp_host">SMTP Host</Label>
                  <Input
                    id="smtp_host"
                    value={settings.smtp_host}
                    onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
                    placeholder="smtp.gmail.com"
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground">
                    Common: smtp.gmail.com, smtp.office365.com, smtp.mail.yahoo.com
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp_port">SMTP Port</Label>
                  <Select
                    value={settings.smtp_port}
                    onValueChange={(value) => setSettings({ ...settings, smtp_port: value })}
                  >
                    <SelectTrigger className="font-mono">
                      <SelectValue placeholder="Select port" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="587">587 (TLS)</SelectItem>
                      <SelectItem value="465">465 (SSL)</SelectItem>
                      <SelectItem value="25">25 (None)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    587 for TLS, 465 for SSL, 25 for unencrypted
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtp_user">SMTP Username</Label>
                  <Input
                    id="smtp_user"
                    value={settings.smtp_user}
                    onChange={(e) => setSettings({ ...settings, smtp_user: e.target.value })}
                    placeholder="your-email@gmail.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp_pass">SMTP Password</Label>
                  <div className="relative">
                    <Input
                      id="smtp_pass"
                      type={showPassword ? 'text' : 'password'}
                      value={settings.smtp_pass}
                      onChange={(e) => setSettings({ ...settings, smtp_pass: e.target.value })}
                      placeholder={
                        hasStoredSmtpPassword
                          ? 'Leave blank to keep the current password'
                          : 'your-app-password'
                      }
                      autoComplete="new-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {hasStoredSmtpPassword && !settings.smtp_pass
                      ? 'A password is already stored. Leave this blank to keep the current password.'
                      : 'Use an app password or SMTP password for your mail provider.'}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="smtp_from">From Address</Label>
                <Input
                  id="smtp_from"
                  value={settings.smtp_from}
                  onChange={(e) => setSettings({ ...settings, smtp_from: e.target.value })}
                  placeholder='"Garment Configurator" &lt;noreply@yourdomain.com&gt;'
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Format: &quot;Your Name&quot; &lt;email@domain.com&gt;
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="app_url">Application URL</Label>
                <Input
                  id="app_url"
                  value={settings.app_url}
                  onChange={(e) => setSettings({ ...settings, app_url: e.target.value })}
                  placeholder="http://localhost:3000"
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Base URL for links in emails (e.g., http://localhost:3000)
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={isLoading}>
              <Save className="w-4 h-4 mr-2" />
              {isLoading ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </TabsContent>

        {/* Branding Tab */}
        <TabsContent value="branding" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                Company Information
              </CardTitle>
              <CardDescription>
                Customize your company branding for email communications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="company_name">Company Name</Label>
                  <Input
                    id="company_name"
                    value={settings.company_name}
                    onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
                    placeholder="Your Company Name"
                  />
                  <p className="text-xs text-muted-foreground">
                    Displayed in email headers and footers
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Company Logo</Label>
                  <div className="flex items-center gap-4">
                    {settings.company_logo_url ? (
                      <div className="relative">
                        <img
                          src={settings.company_logo_url}
                          alt="Company Logo"
                          className="h-16 w-auto object-contain border rounded p-1"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          className="absolute -top-2 -right-2 h-6 w-6 p-0"
                          onClick={handleLogoClear}
                        >
                          ×
                        </Button>
                      </div>
                    ) : (
                      <div className="h-16 w-32 border-2 border-dashed rounded flex items-center justify-center text-muted-foreground">
                        <Image className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        aria-label="Upload company logo"
                        title="Upload company logo"
                        className="hidden"
                        onChange={handleLogoUpload}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => logoInputRef.current?.click()}
                        disabled={isUploadingLogo}
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        {isUploadingLogo ? 'Uploading...' : 'Upload Logo'}
                      </Button>
                      <p className="text-xs text-muted-foreground mt-1">
                        PNG, JPG up to 2MB. Recommended: 200x50px
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="support_email">Support &amp; Order Notification Email</Label>
                  <Input
                    id="support_email"
                    type="email"
                    value={settings.support_email}
                    onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
                    placeholder="you@yourcompany.com"
                  />
                  <p className="text-xs text-muted-foreground">
                    New Create orders are emailed here so you get alerts on your phone without checking WordPress.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="support_phone">Support Phone</Label>
                  <Input
                    id="support_phone"
                    value={settings.support_phone}
                    onChange={(e) => setSettings({ ...settings, support_phone: e.target.value })}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="w-5 h-5" />
                Brand Colors
              </CardTitle>
              <CardDescription>
                Choose colors that match your brand identity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <ColorPicker
                    label="Primary Color"
                    color={settings.primary_color}
                    onColorChange={(color) =>
                      setSettings({ ...settings, primary_color: color || '#8B5CF6' })
                    }
                    allowClear={false}
                    placeholder="#8B5CF6"
                  />
                  <p className="text-xs text-muted-foreground">Used for email headers and buttons</p>
                </div>
                <div className="space-y-2">
                  <ColorPicker
                    label="Secondary Color"
                    color={settings.secondary_color}
                    onColorChange={(color) =>
                      setSettings({ ...settings, secondary_color: color || '#EC4899' })
                    }
                    allowClear={false}
                    placeholder="#EC4899"
                  />
                  <p className="text-xs text-muted-foreground">Used for gradients and accents</p>
                </div>
              </div>

              {/* Preview */}
              <div className="mt-4 p-4 border rounded-lg">
                <Label className="text-sm font-medium mb-2 block">Email Header Preview</Label>
                <div
                  className="p-6 rounded-lg text-white text-center"
                  style={{ background: `linear-gradient(135deg, ${settings.primary_color} 0%, ${settings.secondary_color} 100%)` }}
                >
                  {settings.company_logo_url && (
                    <img
                      src={settings.company_logo_url}
                      alt="Logo"
                      className="h-10 mx-auto mb-3 object-contain brightness-0 invert"
                    />
                  )}
                  <h3 className="text-xl font-bold">{settings.company_name}</h3>
                  <p className="text-sm opacity-90 mt-1">Order Confirmed!</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="w-5 h-5" />
                Email Content
              </CardTitle>
              <CardDescription>
                Customize email subjects and footer text
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="order_email_subject">Order Confirmation Subject</Label>
                  <Input
                    id="order_email_subject"
                    value={settings.order_email_subject}
                    onChange={(e) => setSettings({ ...settings, order_email_subject: e.target.value })}
                    placeholder="Order Confirmation #{{orderId}}"
                  />
                  <p className="text-xs text-muted-foreground">
                    Use {'{{orderId}}'} for dynamic order number
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="design_save_email_subject">Design Save Subject</Label>
                  <Input
                    id="design_save_email_subject"
                    value={settings.design_save_email_subject}
                    onChange={(e) => setSettings({ ...settings, design_save_email_subject: e.target.value })}
                    placeholder="Your Garment Design Has Been Saved!"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="footer_text">Footer Text</Label>
                <Textarea
                  id="footer_text"
                  value={settings.footer_text}
                  onChange={(e) => setSettings({ ...settings, footer_text: e.target.value })}
                  placeholder="Thank you for using our service. Need help? Contact our support team."
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  Displayed at the bottom of all emails
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={isLoading}>
              <Save className="w-4 h-4 mr-2" />
              {isLoading ? 'Saving...' : 'Save Branding Settings'}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="test" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Test Email Configuration</CardTitle>
              <CardDescription>
                Send a test email to verify your SMTP settings and see how your branding looks
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="test_email">Test Email Address</Label>
                <Input
                  id="test_email"
                  type="email"
                  placeholder="test@example.com"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                />
              </div>

              <Button onClick={handleTestEmail} disabled={isTesting}>
                <TestTube className="w-4 h-4 mr-2" />
                {isTesting ? 'Sending...' : 'Send Test Email'}
              </Button>

              {testResult && (
                <Alert className={testResult.success ? 'border-green-500' : 'border-red-500'}>
                  {testResult.success ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  )}
                  <AlertDescription>{testResult.message}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="presets" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Gmail Configuration</CardTitle>
              <CardDescription>Quick configuration for Gmail SMTP service</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <Card
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => loadPreset('gmail')}
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">Gmail</CardTitle>
                    <CardDescription>Google's Gmail service</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">Requires 2FA and App Password</p>
                  </CardContent>
                </Card>
              </div>

              <Separator />

              <div className="space-y-2">
                <h4 className="font-medium">Setup Instructions</h4>
                <div className="text-sm text-muted-foreground space-y-2">
                  <p>
                    <strong>Gmail:</strong> Enable 2FA → Generate App Password → Use as SMTP
                    password
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
