// Utility Functions
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type} show`;
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const icon = input.nextElementSibling.querySelector('i');
    
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

// ------------------ Login / Signup ------------------
document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('index.html') || window.location.pathname === '/') {
        // Show forms
        const loginForm = document.getElementById('login-form');
        const signupForm = document.getElementById('signup-form');
        
        document.getElementById('show-signup').onclick = () => {
            loginForm.classList.remove('active-form');
            loginForm.classList.add('hidden-form');
            signupForm.classList.remove('hidden-form');
            signupForm.classList.add('active-form');
        };
        
        document.getElementById('show-login').onclick = () => {
            signupForm.classList.remove('active-form');
            signupForm.classList.add('hidden-form');
            loginForm.classList.remove('hidden-form');
            loginForm.classList.add('active-form');
        };

        // Signup
        signupForm.onsubmit = (e) => {
            e.preventDefault();
            const name = document.getElementById('signup-name').value;
            const email = document.getElementById('signup-email').value;
            const mobile = document.getElementById('signup-mobile').value;
            const password = document.getElementById('signup-password').value;

            let users = JSON.parse(localStorage.getItem('users')) || [];
            if (users.some(u => u.email === email)) {
                showNotification('Email already exists!', 'error');
                return;
            }
            
            users.push({ id: Date.now(), name, email, mobile, password, joined: new Date().toISOString() });
            localStorage.setItem('users', JSON.stringify(users));
            showNotification('Signup successful! Please login.', 'success');
            signupForm.reset();
            
            // Switch to login form
            signupForm.classList.remove('active-form');
            signupForm.classList.add('hidden-form');
            loginForm.classList.remove('hidden-form');
            loginForm.classList.add('active-form');
        };

        // Login
        loginForm.onsubmit = (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            let users = JSON.parse(localStorage.getItem('users')) || [];
            const user = users.find(u => u.email === email && u.password === password);
            
            if (user) {
                localStorage.setItem('currentUser', JSON.stringify(user));
                // Track login history
                let logins = JSON.parse(localStorage.getItem('loginHistory')) || [];
                logins.push({ email, timestamp: new Date().toISOString() });
                localStorage.setItem('loginHistory', JSON.stringify(logins));
                
                showNotification('Login successful! Redirecting...', 'success');
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 1000);
            } else {
                showNotification('Invalid credentials!', 'error');
            }
        };
    }

    // ------------------ Dashboard Logic ------------------
    if (window.location.pathname.includes('dashboard.html')) {
        let currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser) {
            window.location.href = 'index.html';
            return;
        }

        // Update user info in sidebar
        document.getElementById('user-name').textContent = currentUser.name;
        document.getElementById('user-email').textContent = currentUser.email;

        // Navigation
        const navItems = document.querySelectorAll('.nav-item');
        const contentSections = document.querySelectorAll('.content-section');
        
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.getAttribute('data-section');
                
                // Update active nav item
                navItems.forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');
                
                // Show corresponding section
                contentSections.forEach(sec => sec.classList.remove('active'));
                document.getElementById(`${section}-section`).classList.add('active');
            });
        });

        // Logout
        const logoutBtn = document.getElementById('logout-btn');
        logoutBtn.onclick = () => {
            localStorage.removeItem('currentUser');
            showNotification('Logged out successfully!', 'success');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        };

        // Create Group
        const createGroupBtn = document.getElementById('create-group');
        const groupNameInput = document.getElementById('group-name');
        
        createGroupBtn.onclick = () => {
            let name = groupNameInput.value.trim();
            if (!name) {
                showNotification('Please enter a group name', 'error');
                return;
            }
            
            let groups = JSON.parse(localStorage.getItem('groups')) || [];
            let group = {
                id: Date.now(), 
                name: name, 
                createdBy: currentUser.email,
                created: new Date().toISOString(),
                members: [currentUser.email], 
                expenses: []
            };
            
            groups.push(group);
            localStorage.setItem('groups', JSON.stringify(groups));
            groupNameInput.value = '';
            showNotification(`Group "${name}" created successfully!`, 'success');
            renderGroups();
            updateDashboardStats();
        };

        // Modal Logic
        const expenseModal = document.getElementById('expense-modal');
        const groupModal = document.getElementById('group-modal');
        const openModalBtn = document.getElementById('open-expense-modal');
        const closeModalButtons = document.getElementsByClassName('close');
        
        openModalBtn.onclick = () => {
            renderExpenseModal();
            expenseModal.style.display = 'block';
        };
        
        Array.from(closeModalButtons).forEach(button => {
            button.onclick = () => {
                expenseModal.style.display = 'none';
                groupModal.style.display = 'none';
            };
        });
        
        window.onclick = (e) => {
            if (e.target === expenseModal) expenseModal.style.display = 'none';
            if (e.target === groupModal) groupModal.style.display = 'none';
        };

        // Custom percentage toggle
        const contributionSelect = document.getElementById('expense-contribution');
        const customPercentageContainer = document.getElementById('custom-percentage-container');
        
        contributionSelect.addEventListener('change', () => {
            if (contributionSelect.value === 'custom') {
                customPercentageContainer.classList.remove('hidden');
            } else {
                customPercentageContainer.classList.add('hidden');
            }
        });

        // Add Expense
        const addExpenseBtn = document.getElementById('add-expense');
        
        addExpenseBtn.onclick = () => {
            const gId = parseInt(document.getElementById('expense-group').value);
            const payerEmail = document.getElementById('expense-payer').value;
            const amount = parseFloat(document.getElementById('expense-amount').value);
            const contributionType = document.getElementById('expense-contribution').value;
            const description = document.getElementById('expense-description').value || 'Expense';
            
            let contribution = 0;
            if (contributionType === 'custom') {
                contribution = parseFloat(document.getElementById('custom-percentage').value) || 0;
            } else {
                contribution = parseFloat(contributionType);
            }
            
            if (!gId || !payerEmail || !amount || isNaN(amount)) {
                showNotification('Please fill all required fields', 'error');
                return;
            }
            
            let groups = JSON.parse(localStorage.getItem('groups')) || [];
            let group = groups.find(g => g.id === gId);
            
            if (!group.members.includes(payerEmail)) {
                showNotification('Payer must be a group member', 'error');
                return;
            }
            
            group.expenses.push({
                id: Date.now(),
                payer: payerEmail, 
                amount, 
                contribution,
                description,
                date: new Date().toISOString()
            });
            
            localStorage.setItem('groups', JSON.stringify(groups));
            document.getElementById('expense-amount').value = '';
            document.getElementById('custom-percentage').value = '';
            document.getElementById('expense-description').value = '';
            expenseModal.style.display = 'none';
            
            showNotification('Expense added successfully!', 'success');
            renderSettlement();
            updateDashboardStats();
            renderExpenseChart();
        };

        // Render Groups & Payer Dropdown
        function renderGroups() {
            let groups = JSON.parse(localStorage.getItem('groups')) || [];
            const groupsList = document.getElementById('groups-list');
            groupsList.innerHTML = '';
            
            groups.filter(g => g.members.includes(currentUser.email)).forEach(g => {
                const memberCount = g.members.length;
                const expenseCount = g.expenses.length;
                
                const groupCard = document.createElement('div');
                groupCard.className = 'group-card';
                groupCard.innerHTML = `
                    <h3>${g.name}</h3>
                    <p>Created by ${g.createdBy === currentUser.email ? 'you' : g.createdBy}</p>
                    <div class="group-members">
                        ${g.members.slice(0, 5).map(m => `
                            <span class="member-tag">
                                <i class="fas fa-user"></i>${m}
                            </span>
                        `).join('')}
                        ${memberCount > 5 ? `<span class="member-tag">+${memberCount - 5} more</span>` : ''}
                    </div>
                    <div class="group-actions">
                        <button class="btn-icon btn-view" onclick="viewGroup(${g.id})">
                            <i class="fas fa-eye"></i> View
                        </button>
                        <button class="btn-icon btn-add" onclick="addExpenseToGroup(${g.id})">
                            <i class="fas fa-plus"></i> Add Expense
                        </button>
                    </div>
                `;
                
                groupsList.appendChild(groupCard);
            });
            
            if (groupsList.children.length === 0) {
                groupsList.innerHTML = '<p>You are not part of any groups yet. Create your first group!</p>';
            }
        }

        window.viewGroup = function(groupId) {
            let groups = JSON.parse(localStorage.getItem('groups')) || [];
            let group = groups.find(g => g.id === groupId);
            
            if (!group) return;
            
            document.getElementById('group-modal-title').textContent = group.name;
            const membersList = document.getElementById('group-members-list');
            membersList.innerHTML = '<h3>Members</h3>';
            
            group.members.forEach(member => {
                const memberElement = document.createElement('div');
                memberElement.className = 'member-tag';
                memberElement.style.marginBottom = '8px';
                memberElement.innerHTML = `<i class="fas fa-user"></i> ${member}`;
                membersList.appendChild(memberElement);
            });
            
            // Populate users datalist for adding members
            const usersList = document.getElementById('users-list');
            usersList.innerHTML = '';
            const users = JSON.parse(localStorage.getItem('users')) || [];
            
            users.forEach(user => {
                if (!group.members.includes(user.email)) {
                    const option = document.createElement('option');
                    option.value = user.email;
                    usersList.appendChild(option);
                }
            });
            
            document.getElementById('group-modal').style.display = 'block';
        }

        window.addExpenseToGroup = function(groupId) {
            renderExpenseModal();
            document.getElementById('expense-group').value = groupId;
            document.getElementById('expense-modal').style.display = 'block';
        }

        // Add Member to Group
        document.getElementById('add-member-btn').onclick = () => {
            const email = document.getElementById('add-member-input').value.trim();
            if (!email) {
                showNotification('Please enter an email address', 'error');
                return;
            }
            
            let users = JSON.parse(localStorage.getItem('users')) || [];
            if (!users.some(u => u.email === email)) {
                showNotification('User not found with this email', 'error');
                return;
            }
            
            const groupTitle = document.getElementById('group-modal-title').textContent;
            let groups = JSON.parse(localStorage.getItem('groups')) || [];
            let group = groups.find(g => g.name === groupTitle);
            
            if (!group) return;
            
            if (group.members.includes(email)) {
                showNotification('User is already a member of this group', 'error');
                return;
            }
            
            group.members.push(email);
            localStorage.setItem('groups', JSON.stringify(groups));
            document.getElementById('add-member-input').value = '';
            
            showNotification(`Added ${email} to the group`, 'success');
            viewGroup(group.id); // Refresh the view
            renderGroups();
        }

        function renderExpenseModal() {
            let groups = JSON.parse(localStorage.getItem('groups')) || [];
            const expenseGroup = document.getElementById('expense-group');
            const expensePayer = document.getElementById('expense-payer');
            const membersList = document.getElementById('members-list');
            
            // Clear previous options
            expenseGroup.innerHTML = '<option value="">Select Group</option>';
            membersList.innerHTML = '';
            
            // Populate groups
            groups.filter(g => g.members.includes(currentUser.email)).forEach(g => {
                expenseGroup.innerHTML += `<option value="${g.id}">${g.name}</option>`;
            });
            
            // Update members when group changes
            expenseGroup.addEventListener('change', () => {
                const groupId = parseInt(expenseGroup.value);
                const group = groups.find(g => g.id === groupId);
                
                if (!group) return;
                
                // Update payer dropdown and datalist
                expensePayer.value = '';
                membersList.innerHTML = '';
                
                group.members.forEach(member => {
                    const option = document.createElement('option');
                    option.value = member;
                    membersList.appendChild(option);
                });
            });
        }

        // Render Settlement
        function renderSettlement() {
            const summaryDiv = document.getElementById('settlement-summary');
            summaryDiv.innerHTML = '';
            
            let groups = JSON.parse(localStorage.getItem('groups')) || [];
            groups.filter(g => g.members.includes(currentUser.email)).forEach(group => {
                if (group.expenses.length === 0) {
                    summaryDiv.innerHTML += `
                        <div class="card">
                            <h3>${group.name}</h3>
                            <p>No expenses yet</p>
                        </div>
                    `;
                    return;
                }
                
                let balances = {};
                group.members.forEach(m => balances[m] = 0);
                
                // Calculate balances with contributions
                group.expenses.forEach(exp => {
                    const totalAmount = exp.amount + (exp.amount * exp.contribution / 100);
                    balances[exp.payer] += totalAmount;
                });
                
                let total = Object.values(balances).reduce((a, b) => a + b, 0);
                let fairShare = total / group.members.length;
                let settlements = {};
                
                group.members.forEach(m => {
                    settlements[m] = balances[m] - fairShare;
                });
                
                // Display table
                let table = `
                    <div class="card">
                        <h3>${group.name}</h3>
                        <table>
                            <tr>
                                <th>Member</th>
                                <th>Balance</th>
                                <th>Action</th>
                            </tr>
                `;
                
                Object.entries(settlements).forEach(([member, balance]) => {
                    const absBalance = Math.abs(balance).toFixed(2);
                    const isCurrentUser = member === currentUser.email;
                    
                    table += `
                        <tr>
                            <td>${member} ${isCurrentUser ? '(You)' : ''}</td>
                            <td class="${balance >= 0 ? 'positive' : 'negative'}">
                                ${balance >= 0 ? 'Receives' : 'Owes'} ₹${absBalance}
                            </td>
                            <td>
                                ${balance < 0 && !isCurrentUser ? 
                                    `<button class="btn-icon btn-view" onclick="settleUp('${member}', ${absBalance}, ${group.id})">
                                        <i class="fas fa-money-bill-wave"></i> Settle
                                    </button>` : 
                                    ''
                                }
                            </td>
                        </tr>
                    `;
                });
                
                table += '</table></div>';
                summaryDiv.innerHTML += table;
            });
            
            if (summaryDiv.innerHTML === '') {
                summaryDiv.innerHTML = '<p>No settlements needed at this time.</p>';
            }
        }

        window.settleUp = function(member, amount, groupId) {
            if (confirm(`Are you sure you want to mark the payment of ₹${amount} to ${member} as settled?`)) {
                let groups = JSON.parse(localStorage.getItem('groups')) || [];
                let group = groups.find(g => g.id === groupId);
                
                if (!group) return;
                
                // Add settlement record
                if (!group.settlements) group.settlements = [];
                group.settlements.push({
                    from: currentUser.email,
                    to: member,
                    amount: amount,
                    date: new Date().toISOString()
                });
                
                localStorage.setItem('groups', JSON.stringify(groups));
                showNotification('Payment marked as settled!', 'success');
                renderSettlement();
                updateDashboardStats();
            }
        }

        // Update Dashboard Stats
        function updateDashboardStats() {
            let groups = JSON.parse(localStorage.getItem('groups')) || [];
            const userGroups = groups.filter(g => g.members.includes(currentUser.email));
            
            // Update groups count
            document.getElementById('groups-count').textContent = userGroups.length;
            
            // Update expenses count
            const expensesCount = userGroups.reduce((total, group) => total + group.expenses.length, 0);
            document.getElementById('expenses-count').textContent = expensesCount;
            
            // Calculate owed and owed-to-you amounts
            let totalOwed = 0;
            let totalOwedToYou = 0;
            
            userGroups.forEach(group => {
                if (group.expenses.length === 0) return;
                
                let balances = {};
                group.members.forEach(m => balances[m] = 0);
                
                group.expenses.forEach(exp => {
                    const totalAmount = exp.amount + (exp.amount * exp.contribution / 100);
                    balances[exp.payer] += totalAmount;
                });
                
                let total = Object.values(balances).reduce((a, b) => a + b, 0);
                let fairShare = total / group.members.length;
                
                group.members.forEach(member => {
                    const balance = balances[member] - fairShare;
                    if (member === currentUser.email) {
                        if (balance < 0) totalOwed += Math.abs(balance);
                        else totalOwedToYou += balance;
                    }
                });
            });
            
            document.getElementById('owed-amount').textContent = `₹${totalOwed.toFixed(2)}`;
            document.getElementById('owed-to-you').textContent = `₹${totalOwedToYou.toFixed(2)}`;
        }

        // Render Expense Chart
        function renderExpenseChart() {
            const ctx = document.getElementById('expense-chart').getContext('2d');
            let groups = JSON.parse(localStorage.getItem('groups')) || [];
            const userGroups = groups.filter(g => g.members.includes(currentUser.email));
            
            // Calculate expenses by category (for demo, using contribution types as categories)
            const categories = {
                'No Contribution': 0,
                'Driving (40%)': 0,
                'Booking (10%)': 0,
                'Planning (20%)': 0,
                'Custom': 0
            };
            
            userGroups.forEach(group => {
                group.expenses.forEach(expense => {
                    let category;
                    if (expense.contribution === 0) category = 'No Contribution';
                    else if (expense.contribution === 40) category = 'Driving (40%)';
                    else if (expense.contribution === 10) category = 'Booking (10%)';
                    else if (expense.contribution === 20) category = 'Planning (20%)';
                    else category = 'Custom';
                    
                    categories[category] += expense.amount;
                });
            });
            
            // Filter out categories with zero value
            const labels = [];
            const data = [];
            const backgroundColors = [
                '#4361ee', '#3a0ca3', '#4cc9f0', '#f72585', '#fca311'
            ];
            
            let colorIndex = 0;
            for (const [category, value] of Object.entries(categories)) {
                if (value > 0) {
                    labels.push(category);
                    data.push(value);
                    colorIndex = (colorIndex + 1) % backgroundColors.length;
                }
            }
            
            // Destroy previous chart if it exists
            if (window.expenseChartInstance) {
                window.expenseChartInstance.destroy();
            }
            
            // Create new chart
            if (data.length > 0) {
                window.expenseChartInstance = new Chart(ctx, {
                    type: 'pie',
                    data: {
                        labels: labels,
                        datasets: [{
                            data: data,
                            backgroundColor: backgroundColors,
                            borderWidth: 1
                        }]
                    },
                    options: {
                        responsive: true,
                        plugins: {
                            legend: {
                                position: 'bottom'
                            },
                            tooltip: {
                                callbacks: {
                                    label: function(context) {
                                        return `₹${context.raw.toFixed(2)}`;
                                    }
                                }
                            }
                        }
                    }
                });
            } else {
                ctx.font = '16px Arial';
                ctx.fillStyle = '#6c757d';
                ctx.textAlign = 'center';
                ctx.fillText('No expense data available', ctx.canvas.width / 2, ctx.canvas.height / 2);
            }
        }

        // Initialize Dashboard
        renderGroups();
        renderSettlement();
        updateDashboardStats();
        renderExpenseChart();
    }
});