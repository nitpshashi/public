
// Main application logic
class OnboardingApp {
    constructor() {
        this.currentStep = 1;
        this.totalSteps = 4;
        this.applicationId = null;
    }

    init() {
        console.log('Onboarding App initialized');
        this.initializeEventListeners();
        this.setupDOBValidation();
        this.updateProgress();
    }
    
    initializeEventListeners() {
    // File upload event listeners
    document.getElementById('aadhaarFile').addEventListener('change', (e) => {
        window.formValidator.handleMultipleFileUpload(e, 'aadhaar', 'aadhaarFilesNames');
    });

    document.getElementById('panFile').addEventListener('change', (e) => {
        window.formValidator.handleFileUpload(e, 'pan', 'panFileName');
    });

    document.getElementById('educationFile').addEventListener('change', (e) => {
        window.formValidator.handleFileUpload(e, 'education', 'educationFileName');
    });

    document.getElementById('photoFile').addEventListener('change', (e) => {
        window.formValidator.handleFileUpload(e, 'photo', 'photoFileName');
    });

    document.getElementById('experienceFile').addEventListener('change', (e) => {
        window.formValidator.handleFileUpload(e, 'experience', 'experienceFileName');
    });

    // File upload click handlers
    document.querySelectorAll('[data-file-input]').forEach(container => {
        container.addEventListener('click', () => {
            const fileInputId = container.getAttribute('data-file-input');
            document.getElementById(fileInputId).click();
        });
    });

    // Navigation button event listeners
    document.addEventListener('click', (e) => {
        if (e.target.matches('[data-action="next"]')) {
            const step = parseInt(e.target.getAttribute('data-step'));
            window.onboardingApp.nextStep(step);
        }
        
        if (e.target.matches('[data-action="prev"]')) {
            const step = parseInt(e.target.getAttribute('data-step'));
            window.onboardingApp.prevStep(step);
        }
        
        if (e.target.matches('[data-action="submit"]')) {
            window.onboardingApp.submitApplication();
        }
    });
    // Add this to your initializeEventListeners method
    document.getElementById('reloadBtn')?.addEventListener('click', () => {
        window.location.reload();
    });
    console.log('Event listeners initialized');
}

    setupDOBValidation() {
        // Set maximum date for DOB (18 years ago)
        const dobInput = document.getElementById('dob');
        if (dobInput) {
            const today = new Date();
            const maxDate = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
            dobInput.max = maxDate.toISOString().split('T')[0];
        }
    }

    nextStep(step) {
        if (!this.validateStep(step)) return;

        this.hideStep(step);
        this.currentStep = step + 1;
        this.showStep(this.currentStep);
        this.updateProgress();
    }

    prevStep(step) {
        this.hideStep(step);
        this.currentStep = step - 1;
        this.showStep(this.currentStep);
        this.updateProgress();
    }

    hideStep(step) {
        document.getElementById(`step${step}`).classList.remove('active');
        document.querySelector(`.step[data-step="${step}"]`).classList.remove('active');
    }

    showStep(step) {
        document.getElementById(`step${step}`).classList.add('active');
        document.querySelector(`.step[data-step="${step}"]`).classList.add('active');
    }
validateStep(step) {
    window.formValidator.clearErrors(); // Use window.formValidator

    switch (step) {
        case 1:
            if (!window.formValidator.validateStep1()) { // Use window.formValidator
                window.formValidator.displayErrors(); // Use window.formValidator
                return false;
            }
            return true;

        case 2:
            if (!window.formValidator.validateStep2()) { // Use window.formValidator
                window.formValidator.displayErrors(); // Use window.formValidator
                return false;
            }
            return true;

        case 3:
            if (!window.formValidator.validateStep3()) { // Use window.formValidator
                window.formValidator.displayErrors(); // Use window.formValidator
                return false;
            }
            return true;
    }
    return true;
}

    updateProgress() {
        const progress = ((this.currentStep - 1) / (this.totalSteps - 1)) * 100;
        const progressBar = document.getElementById('progress');
        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }
    }

    async submitApplication() {
        if (!this.validateStep(3)) return;

        const submitBtn = document.getElementById('submitBtn');
        const loading = document.getElementById('loading');

        this.setLoadingState(true, submitBtn, loading);

        try {
            // Generate application ID
            this.applicationId = 'ZTFP' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();

            // Upload files to Firebase Storage
            const fileUrls = await this.uploadFiles(this.applicationId);

            // Prepare and save application data
            await this.saveApplicationData(fileUrls);

            // Show success step
            this.showSuccessStep();

        } catch (error) {
            console.error('Error submitting application:', error);
            this.showError('Error submitting application. Please try again.');
        } finally {
            this.setLoadingState(false, submitBtn, loading);
        }
    }
async uploadFiles(applicationId) {
    const fileUrls = {};

    // Upload Aadhaar files (multiple)
    if (window.formValidator.uploadedFiles.aadhaar.length > 0) {
        fileUrls.aadhaar = [];
        for (let i = 0; i < window.formValidator.uploadedFiles.aadhaar.length; i++) {
            const file = window.formValidator.uploadedFiles.aadhaar[i];
            const filePath = `field-partners/${applicationId}/aadhaar_${i}_${Date.now()}`;
            const storageRef = window.storage.ref().child(filePath); // Use window.storage
            await storageRef.put(file);
            const url = await storageRef.getDownloadURL();
            fileUrls.aadhaar.push({
                url: url,
                name: file.name,
                type: i === 0 ? 'front' : 'back'
            });
        }
    }

    // Upload other single files
    const singleFiles = [
        { type: 'pan', file: window.formValidator.uploadedFiles.pan },
        { type: 'education', file: window.formValidator.uploadedFiles.education },
        { type: 'photo', file: window.formValidator.uploadedFiles.photo },
        { type: 'experience', file: window.formValidator.uploadedFiles.experience }
    ];

    for (let item of singleFiles) {
        if (item.file) {
            const filePath = `field-partners/${applicationId}/${item.type}_${Date.now()}`;
            const storageRef = window.storage.ref().child(filePath); // Use window.storage
            await storageRef.put(item.file);
            fileUrls[item.type] = {
                url: await storageRef.getDownloadURL(),
                name: item.file.name
            };
        }
    }

    return fileUrls;
}

async saveApplicationData(fileUrls) {
    const applicationData = {
        applicationId: this.applicationId,
        personalInfo: {
            fullName: document.getElementById('fullName').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            dob: document.getElementById('dob').value,
            address: document.getElementById('address').value,
            city: document.getElementById('city').value,
            state: document.getElementById('state').value,
            pincode: document.getElementById('pincode').value
        },
        areaInfo: {
            workingCities: document.getElementById('workingCities').value.split(',').map(c => c.trim()),
            workingAreas: document.getElementById('workingAreas').value.split(',').map(a => a.trim())
        },
        bankingInfo: {
            bankName: document.getElementById('bankName').value,
            accountHolderName: document.getElementById('accountHolderName').value,
            accountNumber: document.getElementById('accountNumber').value,
            ifscCode: document.getElementById('ifscCode').value,
            upiId: document.getElementById('upiId').value || ''
        },
        documents: fileUrls,
        status: 'pending',
        applicationType: 'field_partner',
        submittedAt: new Date(),
        termsAccepted: true
    };

    await window.db.collection('fieldPartnerApplications').doc(this.applicationId).set(applicationData); // Use window.db
}
    showSuccessStep() {
        this.hideStep(3);
        this.currentStep = 4;
        this.showStep(4);
        this.updateProgress();

        // Display application ID
        const applicationIdElement = document.getElementById('applicationId');
        if (applicationIdElement) {
            applicationIdElement.textContent = this.applicationId;
        }
    }

    setLoadingState(isLoading, submitBtn, loadingElement) {
        if (submitBtn) {
            submitBtn.disabled = isLoading;
            if (isLoading) {
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
            } else {
                submitBtn.innerHTML = 'Submit Application';
            }
        }

        if (loadingElement) {
            loadingElement.style.display = isLoading ? 'block' : 'none';
        }
    }

    showError(message) {
        alert(message); // Replace with your preferred error display method
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', function () {
    window.onboardingApp = new OnboardingApp();
    window.onboardingApp.init();
});

// Global functions for HTML onclick events
window.nextStep = function (step) {
    window.onboardingApp.nextStep(step);
};

window.prevStep = function (step) {
    window.onboardingApp.prevStep(step);
};

window.submitApplication = function () {
    window.onboardingApp.submitApplication();
};

window.removeFile = function (fileType, index) {
    window.formValidator.removeFile(fileType, index);
};