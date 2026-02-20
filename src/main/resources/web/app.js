// Wait for Java bridge to be ready
let bridgeReady = false;

function checkBridge() {
    if (typeof window.calculatorService !== 'undefined') {
        bridgeReady = true;
        console.log('Java bridge ready');
    } else {
        setTimeout(checkBridge, 100);
    }
}

checkBridge();

// Weight unit management
let currentWeightUnit = 'kg';

function switchWeightUnit(unit) {
    const weightInput = document.getElementById('weight');
    const weightUnit = document.getElementById('weightUnit');
    const kgBtn = document.getElementById('kgBtn');
    const lbsBtn = document.getElementById('lbsBtn');
    const currentValue = parseFloat(weightInput.value);
    
    if (currentWeightUnit === unit) {
        return; // Already on this unit
    }
    
    // Convert value if there's a current value
    // Using precise conversion factor: 1 kg = 2.20462262185 lbs
    const KG_TO_LBS = 2.20462262185;
    
    if (currentValue && !isNaN(currentValue)) {
        if (unit === 'lbs') {
            // Convert kg to lbs
            weightInput.value = (currentValue * KG_TO_LBS).toFixed(1);
        } else {
            // Convert lbs to kg
            weightInput.value = (currentValue / KG_TO_LBS).toFixed(1);
        }
    }
    
    // Update unit
    currentWeightUnit = unit;
    weightUnit.textContent = `(${unit})`;
    
    // Update button states
    if (unit === 'kg') {
        kgBtn.classList.add('active');
        lbsBtn.classList.remove('active');
    } else {
        lbsBtn.classList.add('active');
        kgBtn.classList.remove('active');
    }
    
    // Update placeholder
    weightInput.placeholder = `Enter your weight in ${unit}`;
}

// Initialize weight unit toggle on page load
document.addEventListener('DOMContentLoaded', () => {
    const kgBtn = document.getElementById('kgBtn');
    if (kgBtn) {
        kgBtn.classList.add('active');
    }
});

// Calculate macros function
function calculateMacros() {
    if (!bridgeReady) {
        alert('Application is still loading. Please wait...');
        return;
    }

    // Get form values
    const gender = document.querySelector('input[name="gender"]:checked').value;
    const age = parseInt(document.getElementById('age').value);
    let weight = parseFloat(document.getElementById('weight').value);
    const height = parseFloat(document.getElementById('height').value);
    const activity = document.getElementById('activity').value;
    const goal = document.getElementById('goal').value;

    // Validate inputs
    if (!age || !weight || !height) {
        alert('Please fill in all fields');
        return;
    }

    if (age < 1 || age > 120) {
        alert('Please enter a valid age (1-120)');
        return;
    }

    // Convert weight to kg if in lbs, and validate
    // Conversion factor: 1 kg = 2.20462262185 lbs (using precise conversion)
    const KG_TO_LBS = 2.20462262185;
    
    if (currentWeightUnit === 'lbs') {
        // Validate pounds range (2.2 lbs = ~1 kg, 1102 lbs = ~500 kg)
        if (weight < 2.2 || weight > 1102) {
            alert('Please enter a valid weight (2.2-1102 lbs)');
            return;
        }
        // Convert lbs to kg for calculation (backend always expects kg)
        weight = weight / KG_TO_LBS;
    } else {
        // Validate kg range
        if (weight < 1 || weight > 500) {
            alert('Please enter a valid weight (1-500 kg)');
            return;
        }
    }
    
    // Ensure weight is in kg for backend (always convert to kg)
    // The backend calculation uses weight in kg for BMR and protein calculations

    if (height < 1 || height > 300) {
        alert('Please enter a valid height (1-300 cm)');
        return;
    }

    try {
        // Call Java service (weight is now always in kg)
        const result = window.calculatorService.calculate(gender, age, weight, height, activity, goal);
        
        // Parse JSON response
        const data = JSON.parse(result);
        
        if (data.error) {
            alert('Error: ' + data.error);
            return;
        }

        // Display results with animation
        displayResults(data);
    } catch (error) {
        console.error('Calculation error:', error);
        alert('An error occurred during calculation. Please try again.');
    }
}

// Display results with fade-in animation
function displayResults(data) {
    const formSection = document.getElementById('formSection');
    const resultsSection = document.getElementById('resultsSection');
    
    // Hide form section
    formSection.style.display = 'none';
    
    // Show results section
    resultsSection.style.display = 'flex';
    resultsSection.classList.add('visible');
    
    // Reset opacity for animation
    resultsSection.style.opacity = '0';
    
    // Set values
    document.getElementById('caloriesValue').textContent = Math.round(data.calories);
    document.getElementById('proteinValue').textContent = Math.round(data.protein);
    document.getElementById('carbsValue').textContent = Math.round(data.carbs);
    document.getElementById('fatsValue').textContent = Math.round(data.fats);
    
    // Animate fade-in
    setTimeout(() => {
        resultsSection.style.transition = 'opacity 0.5s ease';
        resultsSection.style.opacity = '1';
    }, 10);
    
    // Scroll to top of results
    resultsSection.scrollTop = 0;
}

// Go back to form function
function goBackToForm() {
    const formSection = document.getElementById('formSection');
    const resultsSection = document.getElementById('resultsSection');
    
    // Hide results section
    resultsSection.classList.remove('visible');
    resultsSection.style.display = 'none';
    
    // Show form section
    formSection.style.display = 'flex';
    formSection.classList.remove('hidden');
    
    // Scroll to top of form
    formSection.scrollTop = 0;
}

// Selection view functions
let currentSelectionType = null;

// Make function globally accessible
window.openDialog = function(type) {
    console.log('openDialog called with type:', type);
    currentSelectionType = type;
    const formSection = document.getElementById('formSection');
    const selectionView = document.getElementById('selectionView');
    const selectionTitle = document.getElementById('selectionTitle');
    const selectionOptions = document.getElementById('selectionOptions');
    
    if (!formSection || !selectionView || !selectionTitle || !selectionOptions) {
        console.error('Missing elements:', { formSection, selectionView, selectionTitle, selectionOptions });
        return;
    }
    
    // Hide form
    formSection.style.display = 'none';
    
    // Show selection view
    selectionView.style.display = 'flex';
    console.log('Selection view display set to flex');
    
    // Set title
    if (type === 'activity') {
        selectionTitle.textContent = 'Select Activity Level';
        showActivityOptions(selectionOptions);
    } else if (type === 'goal') {
        selectionTitle.textContent = 'Select Your Goal';
        showGoalOptions(selectionOptions);
    }
};

window.goBackToFormFromSelection = function() {
    const formSection = document.getElementById('formSection');
    const selectionView = document.getElementById('selectionView');
    
    selectionView.style.display = 'none';
    formSection.style.display = 'flex';
    currentSelectionType = null;
};

function showActivityOptions(container) {
    const currentValue = document.getElementById('activity').value;
    const options = [
        { value: 'sedentary', iconType: 'sedentary', title: 'Sedentary', description: 'Little or no exercise', icon: '<svg class="option-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M5.875 11.26h4.616l-.49 4.497H6.366zm1.709 0l.51-2.048a1.25 1.25 0 0 1 1.208-.949h1m3.357.08a2.248 2.248 0 1 0 4.495 0a2.248 2.248 0 0 0-4.495 0m-1.169 7.413v-.33a3.428 3.428 0 0 1 6.254-1.918l.19.3"/><path d="M2.758 13.509H1.76a1 1 0 0 1-.999-1V1.75a1 1 0 0 1 1-.999h18.982a1 1 0 0 1 1 1v5.514M10.381 18.654l-4.276 2.438a1.16 1.16 0 0 0 .176 2.09c.278.1.584.088.853-.032l4.187-1.829"/><path d="M10.002 17.455q0 .263.09.51L12 23.25h7.823l3.337-9.911q.078-.234.08-.48a1.65 1.65 0 0 0-1.688-1.598a2 2 0 0 0-1.799 1.049l-1.888 3.447H11.73a1.83 1.83 0 0 0-1.728 1.698M12 15.757H5.006"/></g></svg>' },
        { value: 'lightly active', iconType: 'lightly', title: 'Lightly Active', description: 'Light exercise 1-3 days/week', icon: '<svg class="option-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="none"><circle cx="11.5" cy="4.5" r="2.5" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" d="m10.341 11.587l.747.075zm.85 6.716a.75.75 0 1 0 1.27-.798zm2.574 4.096a.75.75 0 0 0 1.27-.798zm-7.461-9.267l.732.163zm-1.036 1.205a.75.75 0 1 0 1.464.326zm12.002-1.094l-.237-.711zm.967.468a.75.75 0 0 0-.474-1.422zm-5.655-3.706l-.054.748zm1.838 1.673l-.728.182zm-.08-.3l-.714.233zm-6.987-.938l.47.585zm7.174 1.635l.709-.246zm2.35 1.29l-.172-.73zm-2.785 6.736a.75.75 0 0 0-1.27.798zM9.754 9.925l-.159 1.587l1.493.15l.158-1.587zm.746-.675h-.291v1.5h.291zm-4.928 3.72l-.304 1.367l1.464.326l.304-1.368zm4.928-2.22h1.77v-1.5H10.5zm7.007 3.205l.73-.244l-.474-1.422l-.73.243zM12.27 10.75c.172 0 .22 0 .258.003l.107-1.496c-.105-.007-.217-.007-.365-.007zm2.877.747c-.036-.144-.062-.253-.095-.353l-1.426.467c.012.036.024.082.066.25zm-2.62-.744c.507.037.941.375 1.1.858l1.425-.467a2.75 2.75 0 0 0-2.417-1.887zM10.21 9.25c-.75 0-1.381-.001-1.89.06c-.529.065-1.012.205-1.435.545l.938 1.17c.125-.1.3-.18.678-.226c.397-.048.921-.049 1.709-.049zm-3.173 4.045c.171-.769.286-1.28.42-1.657c.126-.359.242-.513.366-.613l-.938-1.17c-.424.34-.666.78-.843 1.283c-.17.483-.306 1.099-.47 1.832zm6.656-1.435c.048.193.083.337.126.461l1.418-.492a5 5 0 0 1-.089-.332zm3.341.672c-.22.073-.282.093-.328.104l.346 1.46c.127-.03.268-.079.456-.141zm-3.215-.211a2.75 2.75 0 0 0 3.233 1.774l-.346-1.46a1.25 1.25 0 0 1-1.47-.806zm-4.223-.809c-.164 1.641-.273 2.633-.047 3.594l1.46-.343c-.155-.662-.094-1.361.08-3.101zm2.865 5.993c-.93-1.481-1.296-2.08-1.452-2.742l-1.46.343c.226.962.765 1.8 1.643 3.197zm.362 3.394l.943 1.5l1.27-.798l-.943-1.5z"/><path stroke="currentColor" stroke-linecap="round" stroke-width="1.5" d="M9 17.5L6 22"/></g></svg>' },
        { value: 'moderately active', iconType: 'moderately', title: 'Moderately Active', description: 'Moderate exercise 3-5 days/week', icon: '<svg class="option-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M18.5 2.75a1.75 1.75 0 1 0 0 3.5a1.75 1.75 0 0 0 0-3.5M15.25 4.5a3.25 3.25 0 1 1 6.5 0a3.25 3.25 0 0 1-6.5 0M8.972 5.81a3.7 3.7 0 0 1 2.846-.062c2.568 1 3.188 4.35 1.15 6.204l-1.04.946l-.06.054a1.25 1.25 0 0 0 .148 1.938l.004.002l.125.096a7.75 7.75 0 0 1 3.005 6.045V22a.75.75 0 0 1-1.5 0v-.951a6.25 6.25 0 0 0-2.54-4.964l-.006-.005l-.081-.062a2.75 2.75 0 0 1-.11-4.225l.005-.005l1.04-.946c1.215-1.104.845-3.1-.685-3.697a2.2 2.2 0 0 0-1.695.037l-.522.23c-.545.241-.797.352-1.042.474a12 12 0 0 0-1.2.683c-.23.148-.455.308-.94.654l-1.439 1.024a.75.75 0 1 1-.87-1.222L5.021 7.99c.464-.331.717-.511.978-.68q.653-.421 1.348-.767c.279-.138.563-.263 1.085-.493zm6.3 6.008a.75.75 0 0 1 .91-.546a7.5 7.5 0 0 0 3.636 0a.75.75 0 0 1 .364 1.456a9 9 0 0 1-4.364 0a.75.75 0 0 1-.546-.91M9.48 16.424a.75.75 0 0 1 .096 1.056l-.26.311A8.22 8.22 0 0 1 3 20.75a.75.75 0 0 1 0-1.5a6.72 6.72 0 0 0 5.164-2.419l.26-.311a.75.75 0 0 1 1.056-.096" clip-rule="evenodd"/></svg>' },
        { value: 'very active', iconType: 'very', title: 'Very Active', description: 'Hard exercise 6-7 days/week', icon: '<svg class="option-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" d="M.5 11v5m2-6v7m21-6v5m-2-6v7m-19-3.5h19m-7.5 2l2 8.35m-6-8.35l-2 8.35m9.5-10.35l-1.5-6s-1.5-1-4-1s-4 1-4 1l-1.5 6m5.35-9s-1.6-1-1.6-2.25a1.747 1.747 0 1 1 3.496 0c0 1.25-1.596 2.25-1.596 2.25z" stroke-width="1"/></svg>' },
        { value: 'extremely active', iconType: 'extremely', title: 'Extremely Active', description: 'Very hard exercise, physical job', icon: '<svg class="option-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' }
    ];
    
    container.innerHTML = options.map(opt => `
        <div class="selection-option ${opt.value === currentValue ? 'active' : ''}" onclick="window.selectOption('activity', '${opt.value}', '${opt.iconType}')">
            ${opt.icon}
            <div class="option-content">
                <div class="option-title">${opt.title}</div>
                <div class="option-description">${opt.description}</div>
            </div>
            <svg class="option-check" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M16.667 5L7.5 14.167L3.333 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        </div>
    `).join('');
}

function showGoalOptions(container) {
    const currentValue = document.getElementById('goal').value;
    const options = [
        { value: 'aggressive cut', iconType: 'aggressive', title: 'Aggressive Cut', description: '25% calorie deficit', icon: '<svg class="option-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
        { value: 'moderate cut', iconType: 'moderate', title: 'Moderate Cut', description: '15% calorie deficit', icon: '<svg class="option-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/><path d="M12 6V12L16 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' },
        { value: 'recomp', iconType: 'recomp', title: 'Recomp', description: 'Maintenance calories', icon: '<svg class="option-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2V22M12 2L8 6M12 2L16 6M12 22L8 18M12 22L16 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' }
    ];
    
    container.innerHTML = options.map(opt => `
        <div class="selection-option ${opt.value === currentValue ? 'active' : ''}" onclick="window.selectOption('goal', '${opt.value}', '${opt.iconType}')">
            ${opt.icon}
            <div class="option-content">
                <div class="option-title">${opt.title}</div>
                <div class="option-description">${opt.description}</div>
            </div>
            <svg class="option-check" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M16.667 5L7.5 14.167L3.333 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        </div>
    `).join('');
}

window.selectOption = function(type, value, iconType) {
    // Update hidden input
    document.getElementById(type).value = value;
    
    // Update display with appropriate SVG icon
    const display = document.getElementById(type + 'Display');
    let iconSvg = '';
    let text = '';
    
    if (type === 'activity') {
        const activityIcons = {
            'sedentary': '<svg class="select-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M5.875 11.26h4.616l-.49 4.497H6.366zm1.709 0l.51-2.048a1.25 1.25 0 0 1 1.208-.949h1m3.357.08a2.248 2.248 0 1 0 4.495 0a2.248 2.248 0 0 0-4.495 0m-1.169 7.413v-.33a3.428 3.428 0 0 1 6.254-1.918l.19.3"/><path d="M2.758 13.509H1.76a1 1 0 0 1-.999-1V1.75a1 1 0 0 1 1-.999h18.982a1 1 0 0 1 1 1v5.514M10.381 18.654l-4.276 2.438a1.16 1.16 0 0 0 .176 2.09c.278.1.584.088.853-.032l4.187-1.829"/><path d="M10.002 17.455q0 .263.09.51L12 23.25h7.823l3.337-9.911q.078-.234.08-.48a1.65 1.65 0 0 0-1.688-1.598a2 2 0 0 0-1.799 1.049l-1.888 3.447H11.73a1.83 1.83 0 0 0-1.728 1.698M12 15.757H5.006"/></g></svg>',
            'lightly': '<svg class="select-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"><g fill="none"><circle cx="11.5" cy="4.5" r="2.5" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" d="m10.341 11.587l.747.075zm.85 6.716a.75.75 0 1 0 1.27-.798zm2.574 4.096a.75.75 0 0 0 1.27-.798zm-7.461-9.267l.732.163zm-1.036 1.205a.75.75 0 1 0 1.464.326zm12.002-1.094l-.237-.711zm.967.468a.75.75 0 0 0-.474-1.422zm-5.655-3.706l-.054.748zm1.838 1.673l-.728.182zm-.08-.3l-.714.233zm-6.987-.938l.47.585zm7.174 1.635l.709-.246zm2.35 1.29l-.172-.73zm-2.785 6.736a.75.75 0 0 0-1.27.798zM9.754 9.925l-.159 1.587l1.493.15l.158-1.587zm.746-.675h-.291v1.5h.291zm-4.928 3.72l-.304 1.367l1.464.326l.304-1.368zm4.928-2.22h1.77v-1.5H10.5zm7.007 3.205l.73-.244l-.474-1.422l-.73.243zM12.27 10.75c.172 0 .22 0 .258.003l.107-1.496c-.105-.007-.217-.007-.365-.007zm2.877.747c-.036-.144-.062-.253-.095-.353l-1.426.467c.012.036.024.082.066.25zm-2.62-.744c.507.037.941.375 1.1.858l1.425-.467a2.75 2.75 0 0 0-2.417-1.887zM10.21 9.25c-.75 0-1.381-.001-1.89.06c-.529.065-1.012.205-1.435.545l.938 1.17c.125-.1.3-.18.678-.226c.397-.048.921-.049 1.709-.049zm-3.173 4.045c.171-.769.286-1.28.42-1.657c.126-.359.242-.513.366-.613l-.938-1.17c-.424.34-.666.78-.843 1.283c-.17.483-.306 1.099-.47 1.832zm6.656-1.435c.048.193.083.337.126.461l1.418-.492a5 5 0 0 1-.089-.332zm3.341.672c-.22.073-.282.093-.328.104l.346 1.46c.127-.03.268-.079.456-.141zm-3.215-.211a2.75 2.75 0 0 0 3.233 1.774l-.346-1.46a1.25 1.25 0 0 1-1.47-.806zm-4.223-.809c-.164 1.641-.273 2.633-.047 3.594l1.46-.343c-.155-.662-.094-1.361.08-3.101zm2.865 5.993c-.93-1.481-1.296-2.08-1.452-2.742l-1.46.343c.226.962.765 1.8 1.643 3.197zm.362 3.394l.943 1.5l1.27-.798l-.943-1.5z"/><path stroke="currentColor" stroke-linecap="round" stroke-width="1.5" d="M9 17.5L6 22"/></g></svg>',
            'moderately': '<svg class="select-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M18.5 2.75a1.75 1.75 0 1 0 0 3.5a1.75 1.75 0 0 0 0-3.5M15.25 4.5a3.25 3.25 0 1 1 6.5 0a3.25 3.25 0 0 1-6.5 0M8.972 5.81a3.7 3.7 0 0 1 2.846-.062c2.568 1 3.188 4.35 1.15 6.204l-1.04.946l-.06.054a1.25 1.25 0 0 0 .148 1.938l.004.002l.125.096a7.75 7.75 0 0 1 3.005 6.045V22a.75.75 0 0 1-1.5 0v-.951a6.25 6.25 0 0 0-2.54-4.964l-.006-.005l-.081-.062a2.75 2.75 0 0 1-.11-4.225l.005-.005l1.04-.946c1.215-1.104.845-3.1-.685-3.697a2.2 2.2 0 0 0-1.695.037l-.522.23c-.545.241-.797.352-1.042.474a12 12 0 0 0-1.2.683c-.23.148-.455.308-.94.654l-1.439 1.024a.75.75 0 1 1-.87-1.222L5.021 7.99c.464-.331.717-.511.978-.68q.653-.421 1.348-.767c.279-.138.563-.263 1.085-.493zm6.3 6.008a.75.75 0 0 1 .91-.546a7.5 7.5 0 0 0 3.636 0a.75.75 0 0 1 .364 1.456a9 9 0 0 1-4.364 0a.75.75 0 0 1-.546-.91M9.48 16.424a.75.75 0 0 1 .096 1.056l-.26.311A8.22 8.22 0 0 1 3 20.75a.75.75 0 0 1 0-1.5a6.72 6.72 0 0 0 5.164-2.419l.26-.311a.75.75 0 0 1 1.056-.096" clip-rule="evenodd"/></svg>',
            'very': '<svg class="select-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" d="M.5 11v5m2-6v7m21-6v5m-2-6v7m-19-3.5h19m-7.5 2l2 8.35m-6-8.35l-2 8.35m9.5-10.35l-1.5-6s-1.5-1-4-1s-4 1-4 1l-1.5 6m5.35-9s-1.6-1-1.6-2.25a1.747 1.747 0 1 1 3.496 0c0 1.25-1.596 2.25-1.596 2.25z" stroke-width="1"/></svg>',
            'extremely': '<svg class="select-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        };
        const activityTexts = {
            'sedentary': 'Sedentary',
            'lightly': 'Lightly Active',
            'moderately': 'Moderately Active',
            'very': 'Very Active',
            'extremely': 'Extremely Active'
        };
        iconSvg = activityIcons[iconType] || activityIcons['moderately'];
        text = activityTexts[iconType] || activityTexts['moderately'];
    } else if (type === 'goal') {
        const goalIcons = {
            'aggressive': '<svg class="select-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            'moderate': '<svg class="select-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/><path d="M12 6V12L16 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
            'recomp': '<svg class="select-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2V22M12 2L8 6M12 2L16 6M12 22L8 18M12 22L16 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        };
        const goalTexts = {
            'aggressive': 'Aggressive Cut',
            'moderate': 'Moderate Cut',
            'recomp': 'Recomp'
        };
        iconSvg = goalIcons[iconType] || goalIcons['moderate'];
        text = goalTexts[iconType] || goalTexts['moderate'];
    }
    
    display.innerHTML = iconSvg + `<span class="select-text">${text}</span>`;
    
    // Go back to form automatically after selection
    window.goBackToFormFromSelection();
};

// Close dialog on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const dialogs = document.querySelectorAll('.dialog-overlay.show');
        dialogs.forEach(dialog => {
            const type = dialog.id.replace('Dialog', '');
            closeDialog(type);
        });
    }
});

// Allow Enter key to trigger calculation
document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        calculateMacros();
    }
});

// Drag to calculate functionality
function initDragToCalculate() {
    const slider = document.getElementById('btnSliderTrack');
    const thumb = document.getElementById('btnSliderThumb');
    
    if (!slider || !thumb) {
        setTimeout(initDragToCalculate, 100);
        return;
    }
    
    let isDragging = false;
    let currentX = 0;
    let startX = 0;
    let thumbStartX = 0;
    
    function updateThumbPosition(x) {
        const rect = slider.getBoundingClientRect();
        const relativeX = x - rect.left;
        const thumbWidth = 56;
        const sliderWidth = rect.width;
        const maxTranslate = sliderWidth - thumbWidth - 4; // 4px margin on right
        
        // Calculate new position based on drag
        const newX = relativeX - startX + thumbStartX;
        const clampedX = Math.max(4, Math.min(newX, maxTranslate));
        
        thumb.style.transform = `translateX(${clampedX}px) translateY(-50%)`;
        currentX = clampedX;
        
        // Update text opacity based on progress
        const progress = clampedX / maxTranslate;
        const text = slider.querySelector('.btn-text');
        if (text) {
            text.style.opacity = Math.max(0, 1 - progress * 1.5);
        }
        
        return clampedX >= maxTranslate * 0.9; // 90% threshold
    }

    function handleStart(e) {
        isDragging = true;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const rect = slider.getBoundingClientRect();
        startX = clientX;
        
        // Get current thumb position
        const thumbRect = thumb.getBoundingClientRect();
        thumbStartX = thumbRect.left - rect.left;
        
        slider.classList.add('dragging');
        thumb.style.transition = 'none';
        e.preventDefault();
        e.stopPropagation();
    }

    function handleMove(e) {
        if (!isDragging) return;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const completed = updateThumbPosition(clientX);
        
        if (completed) {
            slider.classList.add('completed');
        } else {
            slider.classList.remove('completed');
        }
        e.preventDefault();
        e.stopPropagation();
    }

    function handleEnd(e) {
        if (!isDragging) return;
        isDragging = false;
        slider.classList.remove('dragging');
        
        const rect = slider.getBoundingClientRect();
        const thumbWidth = 56;
        const sliderWidth = rect.width;
        const maxTranslate = sliderWidth - thumbWidth - 4;
        const threshold = maxTranslate * 0.9;
        
        if (currentX >= threshold) {
            // Trigger calculation
            slider.classList.add('completed');
            thumb.style.transition = 'transform 0.3s ease';
            thumb.style.transform = `translateX(${maxTranslate}px) translateY(-50%)`;
            
            setTimeout(() => {
                calculateMacros();
                // Reset after a delay
                setTimeout(() => {
                    thumb.style.transition = 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
                    thumb.style.transform = 'translateX(4px) translateY(-50%)';
                    const text = slider.querySelector('.btn-text');
                    if (text) {
                        text.style.opacity = '1';
                    }
                    slider.classList.remove('completed');
                    setTimeout(() => {
                        thumb.style.transition = '';
                    }, 400);
                }, 500);
            }, 100);
        } else {
            // Snap back
            thumb.style.transition = 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
            thumb.style.transform = 'translateX(4px) translateY(-50%)';
            const text = slider.querySelector('.btn-text');
            if (text) {
                text.style.opacity = '1';
            }
            slider.classList.remove('completed');
            setTimeout(() => {
                thumb.style.transition = '';
            }, 400);
        }
        e.preventDefault();
        e.stopPropagation();
    }

    // Mouse events
    thumb.addEventListener('mousedown', handleStart);
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleEnd);

    // Touch events
    thumb.addEventListener('touchstart', handleStart, { passive: false });
    document.addEventListener('touchmove', handleMove, { passive: false });
    document.addEventListener('touchend', handleEnd, { passive: false });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDragToCalculate);
} else {
    initDragToCalculate();
}

