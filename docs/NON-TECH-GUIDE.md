# Non-Technical Guide for the 3D Garment Configurator

## What this experience delivers

Welcome to the 3D Garment Configurator - a comprehensive platform that transforms how your team designs, customizes, and manages garment collections. This guide is written specifically for non-technical users including designers, merchandisers, marketing teams, and business stakeholders.

### Core capabilities

- **Interactive 3D Showroom**: A browser-based 3D visualization system powered by Babylon.js that renders outfits in real-time. Every change you make is instantly visible on the 3D model, and all configurations automatically sync with your Garment Design 2000+ deployments.

- **No-Code Design Tools**: Purpose-built controls allow styling teams to explore and configure:
  - 14 different neck designs (V-neck, scoop, halter, asymmetrical, etc.)
  - 12 sleeve variations (bell, bishop, puffed, sleeveless, etc.)
  - 16 skirt styles (pleated, draped, fishtail, etc.)
  - 30+ color options for body, sleeves, trim, and podium
  - Texture patterns and logo placements
  - Standard and custom sizing options

- **Admin Management Portal**: A secure dashboard where merchandisers and team leads can:
  - Enable/disable models in the catalog
  - Review all saved customer configurations
  - Upload and organize design patterns
  - Monitor usage statistics and trending designs
  - Export configuration data for production teams

### Who should use this guide

- **Design Teams**: Learn how to use the configurator to visualize garment combinations
- **Merchandisers**: Understand the admin portal for catalog management
- **Marketing Teams**: Discover how to access saved designs and customer preferences
- **Production Coordinators**: Learn about exporting configuration files for manufacturing

## Complete step-by-step workflow (no coding required)

### Getting started

**For live deployment**: Navigate to `https://vercel.com/enisenisnisis-projects/v0-3-d-garment-configurator` (your production URL)

**For local testing**: If your development team has set up a local environment, visit `http://localhost:3000` after running `npm run dev` in the terminal.

The main screen displays a 3D model on a podium with interactive controls. The interface adapts based on your device:

- **Desktop**: Controls appear in a left sidebar
- **Tablet**: Controls appear in a collapsible panel
- **Mobile**: Controls appear in a bottom sheet that you can swipe up/down

### Step 1: Design your garment (Choose structure)

This is where you select the fundamental design elements that define your garment's shape and style.

**Selecting the neck design:**

1. Look for the "Neck Design" card (appears at the top on desktop, in the bottom sheet on mobile)
2. Click any neck style button. Available options include:
   - **V-neck**: Classic V-shaped neckline
   - **Scoop**: Rounded U-shaped neckline
   - **Halter**: Ties or wraps around the neck
   - **Asymmetrical**: Off-center or one-shoulder design
   - **High neck**: Covers the collarbone area
   - **Sweetheart**: Heart-shaped neckline
   - **Square**: Straight horizontal neckline
   - **Jewel**: Round, sits at the base of the throat
   - And 6 more options...
3. The 3D model updates immediately to show your selection
4. The selected neck style is highlighted and shown in a purple/pink badge

**Selecting the sleeve design:**

1. After choosing a neck, the "Sleeve Design" section becomes available
2. Available sleeve options change based on your neck selection (this ensures only compatible combinations are shown)
3. Choose from options like:
   - **Bell**: Flares out at the wrist
   - **Bishop**: Full sleeve gathered at the cuff
   - **Puffed**: Volume at the shoulder
   - **Sleeveless**: No sleeves
   - **Waterfall**: Cascading drape
   - **Ruffle**: Decorative gathered fabric
   - And 6 more styles...
4. Watch the 3D model update with your sleeve choice

**Selecting the skirt design:**

1. Available after neck and sleeve are chosen
2. Choose from 16 different skirt styles:
   - **Pleated**: Structured folds
   - **Draped**: Flowing fabric
   - **Fishtail**: Fitted through hips, flares at knee
   - **Maxi full circle**: Full length circular skirt
   - **Midi full circle**: Mid-calf circular skirt
   - **Mini full circle**: Short circular skirt
   - **Ruched**: Gathered for texture
   - **Flamenco**: Tiered ruffled layers
   - And 8 more options...

**Important tips for Step 1:**

- You must complete all three selections (neck, sleeve, skirt) before proceeding
- If you try to skip ahead, you'll see a friendly reminder message
- You can change any selection at any time - the model updates instantly
- Use the model rotation (drag with mouse or finger) to view from all angles

### Step 2: Customize colors and details

Now that your garment structure is set, it's time to add color and personality.

**Choosing colors:**

1. Click the "Customize" step (or "Next" button if on mobile)
2. You'll see separate color pickers for:

   **Body color** (main garment fabric):
   - Click any color swatch from the 30-color palette
   - Colors include: Black, White, Red, Blue, Green, Yellow, Orange, Purple, Pink, Brown, Gray, Gold, Turquoise, Coral, and many more
   - The 3D model updates instantly to show your color choice
   - Current selection is highlighted with a border

   **Sleeve color** (if your design has sleeves):
   - Works the same as body color
   - Can match or contrast with body color
   - Independent color selection

   **Neck trim color**:
   - Color for neckline trim or accent details
   - Often used for contrasting borders
   - Defaults to black but can be any color

   **Podium color** (optional):
   - Change the color of the display platform
   - Useful for presentation screenshots
   - Doesn't affect the garment export

**Adding textures and patterns:**

1. Click "Add Texture" or "Pattern Library" button
2. Browse available fabric patterns and prints
3. Click any pattern to preview it on the model
4. Patterns can be applied to body, sleeves, or both
5. Mix solid colors with patterns for unique combinations

**Logo placement (optional):**

1. Click "Add Logo" if you want to include branding
2. Upload your logo file (PNG or SVG recommended)
3. Drag the logo on the 3D model to position it
4. Resize using the corner handles
5. Preview from multiple angles to ensure placement looks good

**Advanced options:**

- **Auto-rotate**: Toggle to make the model spin automatically (great for presentations)
- **Show/hide body**: Toggle the mannequin visibility to focus on garment structure
- **Add pocket**: Check this option to include a pocket detail (if available for your design)

### Step 3: Select size and fit

The final step ensures the garment will be manufactured to the correct specifications.

**Standard sizing (recommended for most orders):**

1. Click "Standard Size" tab
2. Select from: XS, S, M, L, XL, XXL
3. A size chart appears showing measurements for your selection:
   - **XS**: Bust 32-33", Waist 24-25", Hips 34-35"
   - **S**: Bust 34-35", Waist 26-27", Hips 36-37"
   - **M**: Bust 36-37", Waist 28-29", Hips 38-39"
   - **L**: Bust 38-40", Waist 30-32", Hips 40-42"
   - **XL**: Bust 42-44", Waist 34-36", Hips 44-46"
   - **XXL**: Bust 46-48", Waist 38-40", Hips 48-50"
4. Measurements are in inches; refer to your measurement guide for conversions

**Custom measurements (for precise fitting):**

1. Click "Custom Measurements" tab
2. Enter measurements in the provided fields:
   - **Bust**: Measure around the fullest part of the chest
   - **Waist**: Measure around the natural waistline
   - **Hips**: Measure around the fullest part of the hips
   - **Length** (optional): Desired garment length from shoulder to hem
3. All measurements should be in inches
4. Required fields are marked with an asterisk (\*)
5. A visual guide shows where each measurement should be taken

**Additional notes field:**

1. Add any special instructions for production
2. Examples:
   - "Extra length in sleeves"
   - "Prefer looser fit through waist"
   - "Rush order for event on [date]"
   - "Match existing garment #12345"
3. Maximum 500 characters

### Step 4: Save your design

After completing all three steps, you can save your configuration for later reference, sharing, or production.

**Saving process:**

1. Look for the green "Save Design" button (appears in footer on desktop after Step 3)
2. Click "Save Design" to open the save dialog
3. Fill in the form:
   - **Email** (required): Enter your email address for identification
   - **First Name** (optional): Your first name
   - **Last Name** (optional): Your last name
4. Click "Save & Download"

**What happens when you save:**

1. **Database storage**: Your configuration is saved to the system database with a unique ID
2. **Automatic downloads**: Two files download to your device:
   - **JSON file** (configuration-YYYY-MM-DD-HH-MM-SS.json): Contains all technical specifications
   - **PNG file** (design-YYYY-MM-DD-HH-MM-SS.png): Screenshot of your 3D model
3. **Confirmation message**: You'll see "Design saved successfully!"
4. **Admin visibility**: Your design immediately appears in the admin dashboard

**Using your saved files:**

The **JSON file** contains:

```
- Timestamp of creation
- Model filename (neck/sleeve/skirt combination)
- All color selections
- Texture/pattern information
- Size or custom measurements
- Logo details (if added)
- Your contact information
```

Share this JSON file with:

- Production teams for manufacturing
- Quality control for verification
- Sales team for quote generation
- Marketing for catalog updates

The **PNG file** is a high-quality screenshot showing:

- Your complete design from the best angle
- All colors and details visible
- Professional presentation quality

Use this PNG for:

- Client presentations
- Marketing materials
- Social media posts
- Email communications
- Catalog imagery

### Mobile-specific features

**Bottom sheet navigation:**

1. **Peek view**: Swipe up from bottom to see current step indicator
2. **Half view**: Swipe up again to see full step controls
3. **Full view**: Swipe up once more to maximize control panel
4. **Close**: Swipe down or tap outside to minimize

**Step navigation:**

- Tap the floating dots at the bottom to switch between steps
- Each step is numbered (1, 2, 3) for easy tracking
- Current step is highlighted in purple/pink gradient

**Viewing the model:**

- Model stays visible even when controls are open
- Pinch to zoom in/out on the 3D model
- Rotate by dragging with one finger
- Double-tap to reset view

**Tips for mobile users:**

- Keep the sheet in peek mode while exploring the 3D model
- Expand to half or full view when making selections
- Use landscape mode for larger model view
- Screenshot button captures current view for quick sharing

## Admin portal guide (for merchandisers and team leads)

### Accessing the admin portal

**Important**: The correct URL is `/admin` (NOT `/admin/login`)

**Login options:**

1. **Email and password**:
   - Navigate to `https://[your-domain]/admin`
   - Click the "Sign In" tab
   - Enter your registered email address
   - Enter your password
   - Click "Sign In" button
   - You'll be redirected to the dashboard

2. **Google OAuth** (recommended for faster access):
   - Navigate to `https://[your-domain]/admin`
   - Click "Sign in with Google" button
   - Select your Google account
   - Authorize the application
   - Automatic redirect to dashboard
   - Future logins will be even faster

**First-time setup** (for system administrators):

If you're setting up the admin portal for the first time, you need to:

1. **Run database schema**:
   - Contact your development team
   - They need to run the `supabase-schema.sql` file
   - This creates all necessary database tables

2. **Create admin account**:
   - Sign up at `/admin` using the "Sign Up" tab
   - Verify your email if using email/password method
   - Ask a developer to run this SQL command:

   ```sql
   INSERT INTO admin_users (user_id, email)
   SELECT id, email FROM auth.users
   WHERE email = 'your-email@example.com';
   ```

3. **Enable Google OAuth** (optional but recommended):
   - See the `GOOGLE-OAUTH-SETUP.md` file for complete instructions
   - Your development team needs to configure this in Supabase

### Dashboard overview

The main dashboard provides a complete overview of your garment configurator system.

**Key metrics at a glance:**

- **Total Models**: Number of 3D models in your catalog (e.g., 1,574 models)
- **Active Configurations**: Number of saved customer designs today
- **Recent Activity**: Last 10 actions in the system
- **Popular Designs**: Most frequently saved combinations this week

**Quick action cards:**

- **Manage Models**: Jump directly to model management
- **View Configurations**: See all saved customer designs
- **Upload Patterns**: Add new textures to the library
- **View Analytics**: Access usage reports and trends

**Bookmarked items:**

- Star your frequently accessed models or configurations
- Quick access list appears on the dashboard
- Click any bookmark to jump to that item

### Model management

Navigate to: Dashboard → Models (or `/admin/dashboard/models`)

**Viewing your model catalog:**

The models page displays all 3D garment models in your system. Each model card shows:

- Model preview thumbnail
- Neck type (e.g., "V-neck")
- Sleeve type (e.g., "Bell")
- Skirt type (e.g., "Pleated")
- Status badge (Active/Inactive)
- Last updated date

**Filtering and searching:**

1. Use the search bar to find specific models
   - Search by: neck type, sleeve type, skirt type, or model ID
   - Example: Type "vneck bell" to find all V-neck designs with bell sleeves

2. Apply filters:
   - **Status filter**: Show only Active or Inactive models
   - **Neck filter**: Select from 14 neck types
   - **Sleeve filter**: Select from 12 sleeve types
   - **Skirt filter**: Select from 16 skirt types

3. Sort options:
   - Newest first
   - Alphabetically (A-Z or Z-A)
   - Most popular (based on usage)

**Enabling/disabling models:**

1. Find the model you want to change
2. Click the toggle switch on the model card
3. **Active** (green): Model appears in the main configurator
4. **Inactive** (gray): Model is hidden from users but not deleted
5. Changes take effect immediately

**Why disable models?**

- Temporarily out of stock fabrics
- Seasonal designs not currently relevant
- Quality control issues pending resolution
- Retiring older designs gradually

**Adding new models:**

1. Click "Add New Model" button
2. Upload the 3D model file (.gltf or .glb format)
3. Follow naming convention: `neck-[type]_sleeve-[type]_skirt-[type].gltf`
4. Example: `neck-vneck_sleeve-bell_skirt-pleated.gltf`
5. Model is automatically categorized based on filename
6. Set initial status (Active/Inactive)
7. Click "Save" to add to catalog

**Bulk operations:**

1. Select multiple models using checkboxes
2. Actions available:
   - Bulk enable/disable
   - Bulk delete (use carefully!)
   - Export model list to CSV
   - Add to favorites

**Model statistics:**

- Click any model card to see detailed stats
- Views: How many times it was previewed
- Saves: How many times it was saved in a configuration
- Last used: Most recent customer interaction
- Trend indicator: Increasing/decreasing popularity

### Configuration management

Navigate to: Dashboard → Configurations (or `/admin/dashboard/configurations`)

**Viewing saved designs:**

This section shows all configurations saved by customers or team members.

**Configuration card displays:**

- Customer name (or "Anonymous User" if no name provided)
- Email address
- Configuration thumbnail (PNG screenshot)
- Model details (neck, sleeve, skirt combination)
- Colors selected
- Size information
- Date and time saved
- Unique configuration ID

**Search and filter capabilities:**

1. **Search by**:
   - Customer email
   - First name or last name
   - Session ID (for anonymous users)
   - Model ID
   - Date range

2. **Filter by**:
   - Date range (today, this week, this month, custom range)
   - Model type (dress, co-ord, etc.)
   - Size (XS, S, M, L, XL, XXL, Custom)
   - Specific neck/sleeve/skirt combinations

**Exporting configurations:**

1. **Single export**:
   - Click any configuration card
   - Click "Download JSON" for technical specifications
   - Click "Download PNG" for visual reference
   - Both files download immediately

2. **Bulk export**:
   - Select multiple configurations using checkboxes
   - Click "Export Selected" button
   - Choose format: JSON, CSV, or ZIP archive
   - All files download as a single package

**Configuration details view:**

Click any configuration to see complete information:

- Full-size 3D model preview
- All color selections with hex codes
- Exact measurements (if custom sizing was used)
- Texture/pattern information
- Logo placement details (if applicable)
- Customer contact information
- Additional notes from customer
- Order history (if integrated with order system)

**Actions you can take:**

- **Email customer**: Click email address to open email client
- **Duplicate design**: Create a copy for modifications
- **Convert to order**: Send to production system (if integrated)
- **Archive**: Move old configurations out of main view
- **Delete**: Permanently remove (requires confirmation)
- **Share**: Generate shareable link for this design

**Usage scenarios:**

- **Quote generation**: Use saved specs to calculate pricing
- **Production planning**: Batch similar designs together
- **Quality control**: Verify customer specifications
- **Marketing insights**: Identify popular combinations
- **Customer service**: Quickly reference customer's previous designs

### Pattern and texture management

Navigate to: Dashboard → Patterns (or `/admin/dashboard/patterns`)

**Pattern library overview:**

This is where you manage all fabric patterns, prints, and textures available in the configurator.

**Viewing patterns:**

- Grid view showing thumbnail of each pattern
- Pattern name
- File size
- Upload date
- Usage count (how many times selected)
- Status (Active/Archived)

**Uploading new patterns:**

1. Click "Upload New Pattern" button
2. Select image file from your computer
   - **Supported formats**: PNG, JPG, SVG
   - **Recommended size**: 2048x2048 pixels
   - **File size limit**: 10 MB
3. Enter pattern details:
   - Name (e.g., "Floral Print Spring 2025")
   - Description (optional)
   - Tags (e.g., "floral, spring, colorful")
   - Category (e.g., "Prints", "Textures", "Solids")
4. Preview the pattern on a 3D model
5. Click "Save" to add to library

**Organizing patterns:**

- Create folders/categories (e.g., "Summer 2025", "Formal", "Casual")
- Drag and drop to reorganize
- Tag patterns with keywords for easy searching
- Set display order (featured patterns appear first)

**Pattern details and editing:**

1. Click any pattern to open detail view
2. Edit pattern properties:
   - Rename pattern
   - Update description
   - Add or remove tags
   - Change category
3. Replace pattern image (if updated version available)
4. View usage history (which configurations used this pattern)

**Pattern status management:**

- **Active**: Available in configurator
- **Featured**: Appears at top of pattern selector
- **Archived**: Hidden from configurator but not deleted (useful for seasonal patterns)
- **Draft**: Uploaded but not yet published

### Analytics and reporting

Navigate to: Dashboard → Analytics (or `/admin/dashboard/analytics`)

**Overview dashboard:**

- Total configurations saved (all time)
- Configurations this month
- Configurations this week
- Configurations today
- Growth rate percentage

**Popular designs report:**

See which combinations are trending:

1. **Top neck types**: Bar chart showing most selected necks
2. **Top sleeve types**: Most popular sleeve designs
3. **Top skirt types**: Most frequently chosen skirts
4. **Top color combinations**: Most used color pairings
5. **Top patterns**: Most selected textures

**Time-based analytics:**

- Hourly activity chart (when do users configure most?)
- Daily activity (which days are busiest?)
- Monthly trends (seasonal patterns)
- Year-over-year comparison

**Customer insights:**

- New vs returning users
- Average time spent configuring
- Step completion rates (how many finish all 3 steps?)
- Mobile vs desktop usage
- Geographic distribution (if available)

**Exporting reports:**

1. Select date range for report
2. Choose metrics to include
3. Select export format:
   - PDF (formatted report with charts)
   - Excel/CSV (raw data for analysis)
   - PowerPoint (presentation-ready slides)
4. Click "Generate Report"
5. Report downloads automatically

**Scheduled reports:**

- Set up automatic weekly or monthly reports
- Reports email to specified addresses
- Customize which metrics to include
- Useful for regular stakeholder updates

### Admin user management

Navigate to: Dashboard → Settings → Users (admin access only)

**Managing admin accounts:**

1. View list of all admin users
2. See each user's:
   - Name and email
   - Role (Super Admin, Admin, Viewer)
   - Last login date
   - Account status (Active/Suspended)

**Adding new admin users:**

1. Click "Invite Admin" button
2. Enter email address
3. Select role:
   - **Super Admin**: Full access, can manage other admins
   - **Admin**: Can manage models, configs, patterns
   - **Viewer**: Read-only access to all data
4. Optional: Add to specific departments
5. Click "Send Invitation"
6. User receives email with setup link

**Role permissions:**

| Feature               | Super Admin | Admin | Viewer |
| --------------------- | ----------- | ----- | ------ |
| View dashboard        | ✓           | ✓     | ✓      |
| View configurations   | ✓           | ✓     | ✓      |
| Enable/disable models | ✓           | ✓     | ✗      |
| Upload patterns       | ✓           | ✓     | ✗      |
| Delete configurations | ✓           | ✓     | ✗      |
| Manage admin users    | ✓           | ✗     | ✗      |
| Access analytics      | ✓           | ✓     | ✓      |
| Export data           | ✓           | ✓     | ✗      |

### Troubleshooting common admin issues

**Can't log in:**

1. Verify you're using correct URL (`/admin`, not `/admin/login`)
2. Check your email for spelling errors
3. Try "Forgot Password" if needed
4. Ensure your email is in the `admin_users` table
5. Contact system administrator if problems persist

**Can't see certain models:**

1. Check if models are marked as Active
2. Verify you have permission to view all models
3. Clear your browser cache
4. Try refreshing the page
5. Check if filters are applied that hide the models

**Configuration downloads failing:**

1. Check your browser's download settings
2. Disable popup blockers temporarily
3. Try a different browser
4. Check if you have sufficient storage space
5. Contact support if issue continues

**Patterns not uploading:**

1. Verify file size is under 10 MB
2. Check file format (PNG, JPG, or SVG only)
3. Ensure file name has no special characters
4. Try compressing the image
5. Check your internet connection speed

**Analytics not loading:**

1. Refresh the page
2. Clear browser cache
3. Check if you have Viewer access or higher
4. Verify date range isn't too large
5. Contact support if data appears missing

## Non-technical reference resources

- `README.md` – Project overview, deployment link, compression workflow (`npm run compress-models`), and Vercel fixes.
- `ADMIN-SETUP-GUIDE.md` – Step-by-step admin provisioning and Supabase instructions.
- `ADMIN-ROUTES.md` – Correct URLs, login tips, and common pitfalls (especially the `/admin` vs `/admin/login` detail).
- `SAVE-DESIGN-FEATURE.md` – How the save feature works, automatic downloads, and troubleshooting tips.
- `QUICK-REFERENCE.md` – Model categories, search tips, and key commands for regenerating data.
- `MODEL-FILES-OVERVIEW.md` – Data sources used by the configurator and where to find the JSON catalog when additional facts are needed.

## Helpful reminders for non-technical stakeholders

- Exported files always include both configuration JSON and a PNG snapshot; share them with production, marketing, or manufacturing teams directly from your downloads folder.
- Use the bottom sheet on mobile to keep the viewer in sight—swipe or tap the handle to adjust height while still interacting with the model.
- Share the admin dashboard links with the right people and remind them to run the SQL script from the `supabase-schema.sql` file before signing up.
- Questions about new patterns, textures, or models should reference the `components.json` catalog so the design team can confirm names and tags.
