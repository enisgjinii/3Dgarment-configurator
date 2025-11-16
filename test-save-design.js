// Test script for save design API endpoint
const testSaveDesign = async () => {
  console.log('🧪 Testing save design API endpoint...');
  
  const testData = {
    user_email: 'test@example.com',
    first_name: 'John',
    last_name: 'Doe',
    model_id: 'neck-jewel_sleeve-bishop_skirt-gypsy.gltf',
    configuration: {
      timestamp: new Date().toISOString(),
      neck: 'jewel',
      sleeve: 'bishop',
      skirt: 'gypsy',
      color: '#FFFFFF',
      size: 'M',
      measurements: {
        bust: '36',
        waist: '28',
        hips: '38'
      }
    },
    screenshot_url: null
  };

  try {
    const response = await fetch('http://localhost:3000/api/user/configurations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });

    const result = await response.json();
    
    if (response.ok) {
      console.log('✅ Save design test passed!');
      console.log('📊 Response:', result);
    } else {
      console.log('❌ Save design test failed!');
      console.log('📊 Error:', result);
    }
  } catch (error) {
    console.error('❌ Test failed with error:', error);
  }
};

// Run the test if server is running
if (typeof window !== 'undefined') {
  // Browser environment - add button to test
  const testButton = document.createElement('button');
  testButton.textContent = 'Test Save Design API';
  testButton.style.position = 'fixed';
  testButton.style.top = '10px';
  testButton.style.right = '10px';
  testButton.style.zIndex = '9999';
  testButton.style.padding = '10px';
  testButton.style.backgroundColor = '#007bff';
  testButton.style.color = 'white';
  testButton.style.border = 'none';
  testButton.style.borderRadius = '5px';
  testButton.style.cursor = 'pointer';
  
  testButton.onclick = testSaveDesign;
  document.body.appendChild(testButton);
  
  console.log('🧪 Test button added. Click to test save design API.');
} else {
  // Node.js environment
  console.log('🧪 Run this in browser console or start the server first');
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { testSaveDesign };
}
