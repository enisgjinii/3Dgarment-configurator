# Quick Start Guide: Save Design Feature

## 🚀 How to Test the Save Design Feature

### 1. Start the Development Server

```bash
npm run dev
```

Navigate to `http://localhost:3000`

### 2. Complete a Design

1. Go to the garment configurator
2. **Step 1**: Select a neck style
3. **Step 2**: Select sleeve and skirt styles
4. **Step 3**: Choose size and measurements

### 3. Save Your Design

1. When you reach **Step 3 (Size Selection)**, you'll see a **"Save Design"** button
2. Click the button to open the save modal
3. Fill in your information:
   - **Email**: Required (e.g., test@example.com)
   - **First Name**: Optional (e.g., John)
   - **Last Name**: Optional (e.g., Doe)
4. Click **"Save Design"**

### 4. Verify the Results

1. **Success Modal**: Should appear with confirmation
2. **Automatic Downloads**:
   - JSON configuration file
   - PNG screenshot of your design
3. **Check Admin Dashboard**:
   - Go to `http://localhost:3000/admin/dashboard/configurations`
   - Your saved design should appear in the list
   - Search by name or email to find it

## 🔧 Manual Database Setup (if needed)

If the save feature doesn't work, you may need to manually add the database fields:

### Option 1: Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Run these SQL commands:

```sql
-- Add new columns to user_configurations table
ALTER TABLE user_configurations
ADD COLUMN IF NOT EXISTS first_name TEXT,
ADD COLUMN IF NOT EXISTS last_name TEXT;

-- Create indexes for better search performance
CREATE INDEX IF NOT EXISTS idx_user_configurations_first_name ON user_configurations(first_name);
CREATE INDEX IF NOT EXISTS idx_user_configurations_last_name ON user_configurations(last_name);
```

### Option 2: Run Migration Script

```bash
# Make executable (if not already done)
chmod +x scripts/migrate-user-fields.js

# Run the migration
node scripts/migrate-user-fields.js
```

## 🧪 Quick API Test

### Using Browser Console

1. Open the configurator page
2. Open browser console (F12)
3. Paste and run this code:

```javascript
fetch('/api/user/configurations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    user_email: 'test@example.com',
    first_name: 'Test',
    last_name: 'User',
    model_id: 'neck-jewel_sleeve-bishop_skirt-gypsy.gltf',
    configuration: { test: true },
  }),
})
  .then((r) => r.json())
  .then(console.log);
```

### Expected Response

```json
{
  "success": true,
  "data": {
    "message": "Configuration saved successfully",
    "user_email": "test@example.com",
    "first_name": "Test",
    "last_name": "User",
    "model_id": "neck-jewel_sleeve-bishop_skirt-gypsy.gltf",
    "created_at": "2025-01-16T..."
  }
}
```

## 🔍 Troubleshooting

### Issue: Save button not visible

- **Solution**: Make sure you're on Step 3 (Size Selection)
- **Check**: The button only appears on the final step

### Issue: Modal doesn't open

- **Check**: Browser console for JavaScript errors
- **Verify**: All components are properly imported

### Issue: API returns error

- **Check**: Supabase connection in .env.local
- **Verify**: Database tables exist
- **Run**: Migration script if needed

### Issue: Files don't download

- **Check**: Browser popup blocker
- **Verify**: 3D viewer canvas exists
- **Try**: Different browser

### Issue: Design not in admin dashboard

- **Check**: Database connection
- **Verify**: RLS policies on user_configurations table
- **Refresh**: The admin dashboard page

## 📱 Mobile Testing

The save button is currently **desktop-only** to ensure proper testing. For mobile:

- The feature can be extended to mobile sheet view
- Test on desktop first to verify functionality

## 🎯 Success Criteria

✅ **Save button appears** on Step 3  
✅ **Modal opens** when button clicked  
✅ **Form validation** works (email required)  
✅ **API saves** configuration to database  
✅ **Files download** automatically  
✅ **Success modal** appears  
✅ **Design appears** in admin dashboard  
✅ **Search works** for name/email

## 📞 Need Help?

If you encounter issues:

1. Check browser console for errors
2. Verify database migration completed
3. Test API endpoint directly
4. Check Supabase dashboard for saved records

## 🚀 Next Steps

After confirming the feature works:

1. Test with different browsers
2. Verify file downloads work correctly
3. Check admin dashboard display
4. Test search functionality
5. Consider mobile implementation
