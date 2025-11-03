class FormValidator {
    constructor() {
        this.errors = [];
        this.uploadedFiles = {
            aadhaar: [],
            pan: null,
            education: null,
            photo: null,
            experience: null
        };
    }

    // Validate step 1 - Personal Information
    validateStep1() {
        this.clearErrors();

        const requiredFields = [
            { id: 'fullName', name: 'Full Name' },
            { id: 'email', name: 'Email' },
            { id: 'phone', name: 'Phone' },
            { id: 'dob', name: 'Date of Birth' },
            { id: 'address', name: 'Address' },
            { id: 'city', name: 'City' },
            { id: 'state', name: 'State' },
            { id: 'pincode', name: 'Pincode' }
        ];

        // Check required fields
        for (let field of requiredFields) {
            const element = document.getElementById(field.id);
            if (!element || !element.value.trim()) {
                this.errors.push(`Please fill in ${field.name}`);
                if (element) element.focus();
                return false;
            }
        }

        // Email validation
        const email = document.getElementById('email').value;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            this.errors.push('Please enter a valid email address');
            document.getElementById('email').focus();
            return false;
        }

        // Phone validation
        const phone = document.getElementById('phone').value;
        if (!/^\d{10}$/.test(phone)) {
            this.errors.push('Please enter a valid 10-digit phone number');
            document.getElementById('phone').focus();
            return false;
        }

        // Age validation (must be 18+)
        const dob = new Date(document.getElementById('dob').value);
        const today = new Date();
        const age = today.getFullYear() - dob.getFullYear();
        const monthDiff = today.getMonth() - dob.getMonth();
        if (age < 18 || (age === 18 && monthDiff < 0)) {
            this.errors.push('You must be at least 18 years old to apply');
            document.getElementById('dob').focus();
            return false;
        }

        return true;
    }

    // Validate step 2 - Document Upload
    validateStep2() {
        this.clearErrors();

        if (this.uploadedFiles.aadhaar.length < 2) {
            this.errors.push('Please upload both front and back of Aadhaar card');
            return false;
        }

        if (!this.uploadedFiles.pan) {
            this.errors.push('Please upload PAN card');
            return false;
        }

        if (!this.uploadedFiles.photo) {
            this.errors.push('Please upload passport photo');
            return false;
        }

        return true;
    }

    // Validate step 3 - Area & Banking Information
    validateStep3() {
        this.clearErrors();

        const requiredFields = [
            { id: 'workingCities', name: 'Working Cities' },
            { id: 'workingAreas', name: 'Working Areas' },
            { id: 'bankName', name: 'Bank Name' },
            { id: 'accountHolderName', name: 'Account Holder Name' },
            { id: 'accountNumber', name: 'Account Number' },
            { id: 'ifscCode', name: 'IFSC Code' }
        ];

        for (let field of requiredFields) {
            const element = document.getElementById(field.id);
            if (!element || !element.value.trim()) {
                this.errors.push(`Please fill in ${field.name}`);
                if (element) element.focus();
                return false;
            }
        }

        // Validate IFSC code format
        const ifscCode = document.getElementById('ifscCode').value;
        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode)) {
            this.errors.push('Please enter a valid IFSC code');
            document.getElementById('ifscCode').focus();
            return false;
        }

        // Validate account number (basic check)
        const accountNumber = document.getElementById('accountNumber').value;
        if (!/^\d{9,18}$/.test(accountNumber)) {
            this.errors.push('Please enter a valid account number (9-18 digits)');
            document.getElementById('accountNumber').focus();
            return false;
        }

        // Check terms acceptance
        const checkboxes = ['termsAgreement', 'dataAccuracy', 'backgroundCheck'];
        for (let checkbox of checkboxes) {
            if (!document.getElementById(checkbox).checked) {
                this.errors.push('Please accept all terms and declarations');
                return false;
            }
        }

        return true;
    }

    // File upload validation
    validateFile(file, fileType) {
        const maxSize = fileType === 'photo' ? 2 * 1024 * 1024 : 5 * 1024 * 1024;

        if (file.size > maxSize) {
            this.errors.push(`${this.getFileTypeName(fileType)} size must be less than ${maxSize / (1024 * 1024)}MB`);
            return false;
        }

        // Validate file types
        const allowedTypes = {
            aadhaar: ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'],
            pan: ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'],
            education: ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'],
            photo: ['image/jpeg', 'image/jpg', 'image/png'],
            experience: ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']
        };

        if (!allowedTypes[fileType].includes(file.type)) {
            this.errors.push(`${this.getFileTypeName(fileType)} must be ${allowedTypes[fileType].includes('application/pdf') ? 'JPEG, PNG, or PDF' : 'JPEG or PNG'}`);
            return false;
        }

        return true;
    }

    getFileTypeName(fileType) {
        const names = {
            aadhaar: 'Aadhaar card',
            pan: 'PAN card',
            education: 'Education certificate',
            photo: 'Passport photo',
            experience: 'Experience certificate'
        };
        return names[fileType] || fileType;
    }

    // Handle file upload
    handleFileUpload(event, fileType, fileNameElementId) {
        const file = event.target.files[0];
        if (file) {
            if (this.validateFile(file, fileType)) {
                this.uploadedFiles[fileType] = file;
                document.getElementById(fileNameElementId).textContent = file.name;
                this.clearErrors();
                return true;
            }
        }
        return false;
    }

    // Handle multiple file upload
    handleMultipleFileUpload(event, fileType, containerElementId) {
        const files = event.target.files;
        const container = document.getElementById(containerElementId);
        container.innerHTML = '';

        this.uploadedFiles[fileType] = [];
        let validFiles = true;

        for (let i = 0; i < files.length; i++) {
            if (this.validateFile(files[i], fileType)) {
                this.uploadedFiles[fileType].push(files[i]);

                const docItem = document.createElement('div');
                docItem.className = 'document-item';
                docItem.innerHTML = `
                    <span>${files[i].name}</span>
                    <i class="fas fa-times" onclick="window.formValidator.removeFile('${fileType}', ${i})"></i>
                `;
                container.appendChild(docItem);
            } else {
                validFiles = false;
            }
        }

        return validFiles;
    }

    // Remove file
    removeFile(fileType, index) {
        this.uploadedFiles[fileType].splice(index, 1);
        document.getElementById(fileType + 'File').value = '';
        this.refreshFileDisplay(fileType);
    }

    refreshFileDisplay(fileType) {
        // Implementation depends on your UI structure
        console.log(`Refreshing display for ${fileType}`);
        
        // Refresh the file display by re-rendering the file list
        const container = document.getElementById(fileType + 'FilesNames');
        if (container && this.uploadedFiles[fileType].length > 0) {
            container.innerHTML = '';
            this.uploadedFiles[fileType].forEach((file, index) => {
                const docItem = document.createElement('div');
                docItem.className = 'document-item';
                docItem.innerHTML = `
                    <span>${file.name}</span>
                    <i class="fas fa-times" onclick="window.formValidator.removeFile('${fileType}', ${index})"></i>
                `;
                container.appendChild(docItem);
            });
        } else if (container) {
            container.innerHTML = '';
        }
    }

    // Clear errors
    clearErrors() {
        this.errors = [];
    }

    // Get errors
    getErrors() {
        return this.errors;
    }

    // Check if valid
    isValid() {
        return this.errors.length === 0;
    }

    // Display errors in UI
    displayErrors(containerId = 'error-messages') {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = '';
            this.errors.forEach(error => {
                const errorElement = document.createElement('div');
                errorElement.className = 'error-message';
                errorElement.textContent = error;
                errorElement.style.color = 'red';
                errorElement.style.margin = '5px 0';
                errorElement.style.padding = '8px';
                errorElement.style.backgroundColor = '#ffe6e6';
                errorElement.style.borderRadius = '4px';
                container.appendChild(errorElement);
            });
        }
    }
}

// Initialize global form validator
window.formValidator = new FormValidator();