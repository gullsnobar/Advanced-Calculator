class SmartCalculator {
    constructor() {
        this.currentInput = '0';
        this.history = this.loadHistory();
        this.initializeElements();
        this.bindEvents();
        this.updateDisplay();
        this.renderHistory();
    }

    initializeElements() {
        this.display = document.getElementById('display');
        this.latexDisplay = document.getElementById('latexDisplay');
        this.expressionInput = document.getElementById('expressionInput');
        this.historyList = document.getElementById('historyList');
        this.exportModal = document.getElementById('exportModal');
        this.toast = document.getElementById('toast');
        this.toastMessage = document.getElementById('toastMessage');
    }

    bindEvents() {
        // Calculator button events are handled by onclick attributes
        
        // Input field events
        this.expressionInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.calculateFromInput();
            }
        });

        // Calculate button
        document.getElementById('calculateBtn').addEventListener('click', () => {
            this.calculateFromInput();
        });

        // History controls
        document.getElementById('clearHistoryBtn').addEventListener('click', () => {
            this.clearHistory();
        });

        document.getElementById('exportBtn').addEventListener('click', () => {
            this.openExportModal();
        });

        // Modal events
        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeExportModal();
        });

        document.getElementById('exportTxtBtn').addEventListener('click', () => {
            this.exportAs('txt');
        });

        document.getElementById('exportJsonBtn').addEventListener('click', () => {
            this.exportAs('json');
        });

        document.getElementById('copyBtn').addEventListener('click', () => {
            this.copyToClipboard();
        });

        // Close modal on outside click
        this.exportModal.addEventListener('click', (e) => {
            if (e.target === this.exportModal) {
                this.closeExportModal();
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardInput(e);
        });
    }

    handleKeyboardInput(e) {
        const key = e.key;
        
        // Prevent default for calculator keys
        if ('0123456789+-*/().='.includes(key) || key === 'Enter' || key === 'Backspace' || key === 'Delete') {
            if (document.activeElement !== this.expressionInput) {
                e.preventDefault();
            }
        }

        // Skip if input field is focused
        if (document.activeElement === this.expressionInput) {
            return;
        }

        switch (key) {
            case '0': case '1': case '2': case '3': case '4':
            case '5': case '6': case '7': case '8': case '9':
                this.inputNumber(key);
                break;
            case '+': case '-': case '*': case '/':
                this.insertOperator(key === '*' ? '*' : key);
                break;
            case '.':
                this.inputNumber('.');
                break;
            case '(':
            case ')':
                this.insertOperator(key);
                break;
            case 'Enter':
            case '=':
                this.calculate();
                break;
            case 'Backspace':
                this.deleteLast();
                break;
            case 'Delete':
            case 'c':
            case 'C':
                this.clearAll();
                break;
            case 'Escape':
                this.clearEntry();
                break;
        }
    }

    updateDisplay() {
        this.display.textContent = this.currentInput;
        this.renderLatex();
    }

    renderLatex() {
        if (!this.latexDisplay) return;
        
        try {
            // Convert common mathematical expressions to LaTeX
            let latexExpression = this.currentInput;
            
            // Replace functions with LaTeX equivalents
            latexExpression = latexExpression
                .replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}')
                .replace(/\^([^+\-*/()]+)/g, '^{$1}')
                .replace(/\^([+\-]?\d+\.?\d*)/g, '^{$1}')
                .replace(/sin\(/g, '\\sin(')
                .replace(/cos\(/g, '\\cos(')
                .replace(/tan\(/g, '\\tan(')
                .replace(/log\(/g, '\\log(')
                .replace(/ln\(/g, '\\ln(')
                .replace(/\*/g, ' \\times ')
                .replace(/pi/g, '\\pi')
                .replace(/e(?![0-9])/g, 'e');

            // Only render if expression is meaningful
            if (latexExpression !== '0' && latexExpression.length > 0) {
                katex.render(latexExpression, this.latexDisplay, {
                    throwOnError: false,
                    displayMode: false
                });
            } else {
                this.latexDisplay.innerHTML = '';
            }
        } catch (error) {
            this.latexDisplay.innerHTML = '';
        }
    }

    inputNumber(num) {
        if (this.currentInput === '0' && num !== '.') {
            this.currentInput = num;
        } else if (this.currentInput === '0' && num === '.') {
            this.currentInput = '0.';
        } else {
            this.currentInput += num;
        }
        this.updateDisplay();
    }

    insertOperator(operator) {
        if (this.currentInput === '0' && operator !== '(' && operator !== '-') {
            return;
        }
        
        this.currentInput += operator;
        this.updateDisplay();
    }

    insertFunction(func) {
        if (this.currentInput === '0') {
            this.currentInput = func;
        } else {
            this.currentInput += func;
        }
        this.updateDisplay();
    }

    deleteLast() {
        if (this.currentInput.length > 1) {
            this.currentInput = this.currentInput.slice(0, -1);
        } else {
            this.currentInput = '0';
        }
        this.updateDisplay();
    }

    clearEntry() {
        this.currentInput = '0';
        this.updateDisplay();
    }

    clearAll() {
        this.currentInput = '0';
        this.updateDisplay();
    }

    calculateFromInput() {
        const expression = this.expressionInput.value.trim();
        if (expression) {
            this.currentInput = expression;
            this.updateDisplay();
            this.calculate();
            this.expressionInput.value = '';
        }
    }

    calculate() {
        try {
            const expression = this.currentInput;
            
            // Replace mathematical functions with JavaScript equivalents
            let jsExpression = expression
                .replace(/\^/g, '**')
                .replace(/sqrt\(/g, 'Math.sqrt(')
                .replace(/sin\(/g, 'Math.sin(')
                .replace(/cos\(/g, 'Math.cos(')
                .replace(/tan\(/g, 'Math.tan(')
                .replace(/log\(/g, 'Math.log10(')
                .replace(/ln\(/g, 'Math.log(')
                .replace(/pi/g, 'Math.PI')
                .replace(/e(?![0-9])/g, 'Math.E');

            // Safely evaluate the expression
            const result = this.safeEvaluate(jsExpression);
            
            if (isNaN(result) || !isFinite(result)) {
                throw new Error('Invalid calculation');
            }

            // Format result
            const formattedResult = this.formatResult(result);
            
            // Add to history
            this.addToHistory(expression, formattedResult);
            
            // Update display
            this.currentInput = formattedResult.toString();
            this.updateDisplay();
            
            this.showToast('Calculation completed!');
        } catch (error) {
            this.showToast('Invalid expression', true);
            console.error('Calculation error:', error);
        }
    }

    safeEvaluate(expression) {
        // Create a safe evaluation context
        const allowedFunctions = {
            Math: Math,
            abs: Math.abs,
            acos: Math.acos,
            asin: Math.asin,
            atan: Math.atan,
            ceil: Math.ceil,
            cos: Math.cos,
            exp: Math.exp,
            floor: Math.floor,
            log: Math.log,
            max: Math.max,
            min: Math.min,
            pow: Math.pow,
            random: Math.random,
            round: Math.round,
            sin: Math.sin,
            sqrt: Math.sqrt,
            tan: Math.tan
        };

        // Use Function constructor for safer evaluation
        const func = new Function(...Object.keys(allowedFunctions), `return ${expression}`);
        return func(...Object.values(allowedFunctions));
    }

    formatResult(result) {
        // Handle very small numbers
        if (Math.abs(result) < 1e-10 && result !== 0) {
            return 0;
        }
        
        // Handle very large numbers
        if (Math.abs(result) > 1e15) {
            return result.toExponential(6);
        }
        
        // Round to avoid floating point precision issues
        const rounded = Math.round(result * 1e10) / 1e10;
        
        // Return integer if it's a whole number
        if (Number.isInteger(rounded)) {
            return rounded;
        }
        
        // Return formatted decimal
        return parseFloat(rounded.toFixed(10));
    }

    addToHistory(expression, result) {
        const historyItem = {
            id: Date.now(),
            expression: expression,
            result: result,
            timestamp: new Date().toLocaleString(),
            latexExpression: this.convertToLatex(expression)
        };
        
        this.history.unshift(historyItem);
        
        // Limit history to 50 items
        if (this.history.length > 50) {
            this.history = this.history.slice(0, 50);
        }
        
        this.saveHistory();
        this.renderHistory();
    }

    convertToLatex(expression) {
        return expression
            .replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}')
            .replace(/\^([^+\-*/()]+)/g, '^{$1}')
            .replace(/sin\(/g, '\\sin(')
            .replace(/cos\(/g, '\\cos(')
            .replace(/tan\(/g, '\\tan(')
            .replace(/log\(/g, '\\log(')
            .replace(/ln\(/g, '\\ln(')
            .replace(/\*/g, ' \\times ')
            .replace(/pi/g, '\\pi');
    }

    renderHistory() {
        if (this.history.length === 0) {
            this.historyList.innerHTML = `
                <div class="history-empty">
                    <p>No calculations yet</p>
                    <small>Your calculation history will appear here</small>
                </div>
            `;
            return;
        }

        this.historyList.innerHTML = this.history.map(item => `
            <div class="history-item" onclick="calculator.useFromHistory('${item.expression}')">
                <div class="history-expression">${this.escapeHtml(item.expression)}</div>
                <div class="history-result">= ${item.result}</div>
                <div class="history-timestamp">${item.timestamp}</div>
            </div>
        `).join('');
    }

    useFromHistory(expression) {
        this.currentInput = expression;
        this.updateDisplay();
        this.showToast('Expression loaded from history');
    }

    clearHistory() {
        if (this.history.length === 0) {
            this.showToast('History is already empty');
            return;
        }
        
        if (confirm('Are you sure you want to clear all calculation history?')) {
            this.history = [];
            this.saveHistory();
            this.renderHistory();
            this.showToast('History cleared');
        }
    }

    saveHistory() {
        try {
            // Store history in memory instead of localStorage for this environment
            this.historyData = JSON.stringify(this.history);
        } catch (error) {
            console.warn('Could not save history:', error);
        }
    }

    loadHistory() {
        try {
            // In a real environment, this would use localStorage
            // For now, return empty array as we can't persist between sessions
            return this.historyData ? JSON.parse(this.historyData) : [];
        } catch (error) {
            console.warn('Could not load history:', error);
            return [];
        }
    }

    openExportModal() {
        if (this.history.length === 0) {
            this.showToast('No calculations to export');
            return;
        }
        
        this.exportModal.style.display = 'block';
        this.updateExportPreview();
    }

    closeExportModal() {
        this.exportModal.style.display = 'none';
    }

    updateExportPreview() {
        const preview = document.getElementById('exportPreview');
        const exportData = this.generateExportData();
        preview.textContent = exportData.slice(0, 500) + (exportData.length > 500 ? '\n...' : '');
    }

    generateExportData() {
        const header = `Smart Calculator - Calculation History\nGenerated on: ${new Date().toLocaleString()}\n${'-'.repeat(50)}\n\n`;
        
        const calculations = this.history.map((item, index) => 
            `${index + 1}. Expression: ${item.expression}\n   Result: ${item.result}\n   Date: ${item.timestamp}\n`
        ).join('\n');
        
        return header + calculations;
    }

    exportAs(format) {
        try {
            let content, filename, mimeType;
            
            if (format === 'txt') {
                content = this.generateExportData();
                filename = `calculator_history_${new Date().toISOString().split('T')[0]}.txt`;
                mimeType = 'text/plain';
            } else if (format === 'json') {
                const exportObj = {
                    exportDate: new Date().toISOString(),
                    calculatorVersion: '1.0',
                    totalCalculations: this.history.length,
                    calculations: this.history
                };
                content = JSON.stringify(exportObj, null, 2);
                filename = `calculator_history_${new Date().toISOString().split('T')[0]}.json`;
                mimeType = 'application/json';
            }
            
            this.downloadFile(content, filename, mimeType);
            this.showToast(`Exported as ${format.toUpperCase()}`);
            this.closeExportModal();
        } catch (error) {
            this.showToast('Export failed', true);
            console.error('Export error:', error);
        }
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    copyToClipboard() {
        try {
            const exportData = this.generateExportData();
            navigator.clipboard.writeText(exportData).then(() => {
                this.showToast('Copied to clipboard');
                this.closeExportModal();
            }).catch(() => {
                // Fallback for older browsers
                const textArea = document.createElement('textarea');
                textArea.value = exportData;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                this.showToast('Copied to clipboard');
                this.closeExportModal();
            });
        } catch (error) {
            this.showToast('Copy failed', true);
            console.error('Copy error:', error);
        }
    }

    showToast(message, isError = false) {
        this.toastMessage.textContent = message;
        this.toast.className = `toast show ${isError ? 'error' : ''}`;
        
        setTimeout(() => {
            this.toast.className = 'toast';
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Global functions for button onclick events
let calculator;

function inputNumber(num) {
    calculator.inputNumber(num);
}

function insertOperator(operator) {
    calculator.insertOperator(operator);
}

function insertFunction(func) {
    calculator.insertFunction(func);
}

function deleteLast() {
    calculator.deleteLast();
}

function clearEntry() {
    calculator.clearEntry();
}

function clearAll() {
    calculator.clearAll();
}

function calculate() {
    calculator.calculate();
}

// Initialize calculator when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    calculator = new SmartCalculator();
});

// Add some utility functions for advanced mathematics
class MathUtils {
    static factorial(n) {
        if (n < 0) return NaN;
        if (n === 0 || n === 1) return 1;
        let result = 1;
        for (let i = 2; i <= n; i++) {
            result *= i;
        }
        return result;
    }
    
    static combinations(n, r) {
        return this.factorial(n) / (this.factorial(r) * this.factorial(n - r));
    }
    
    static permutations(n, r) {
        return this.factorial(n) / this.factorial(n - r);
    }
    
    static gcd(a, b) {
        while (b !== 0) {
            const temp = b;
            b = a % b;
            a = temp;
        }
        return Math.abs(a);
    }
    
    static lcm(a, b) {
        return Math.abs(a * b) / this.gcd(a, b);
    }
}

// Export MathUtils for potential future use
window.MathUtils = MathUtils;