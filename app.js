document.addEventListener('DOMContentLoaded', () => {
    // ==========================================
    // THEME SWITCHER
    // ==========================================
    const body = document.body;
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    
    // Load theme from localStorage
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        body.classList.remove('dark-theme');
        body.classList.add('light-theme');
    } else {
        body.classList.add('dark-theme');
        body.classList.remove('light-theme');
    }

    themeToggleBtn.addEventListener('click', () => {
        if (body.classList.contains('dark-theme')) {
            body.classList.remove('dark-theme');
            body.classList.add('light-theme');
            localStorage.setItem('theme', 'light');
        } else {
            body.classList.add('dark-theme');
            body.classList.remove('light-theme');
            localStorage.setItem('theme', 'dark');
        }
    });

    // ==========================================
    // DAY TAB SWITCHING
    // ==========================================
    const tabButtons = document.querySelectorAll('.tab-btn');
    const timelineContainers = document.querySelectorAll('.timeline-container');
    let activeDay = 1;

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const selectedDay = parseInt(button.getAttribute('data-day'));
            if (selectedDay === activeDay) return;
            
            // Update active tab button
            tabButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');

            // Update active timeline container
            timelineContainers.forEach(container => container.classList.remove('active'));
            document.getElementById(`day-${selectedDay}-timeline`).classList.add('active');

            activeDay = selectedDay;
            updateTimelineState();
        });
    });

    // ==========================================
    // ACCORDION (TRAVEL GUIDE)
    // ==========================================
    const accordionHeaders = document.querySelectorAll('.accordion-header');
    
    // Open the first item by default
    if (accordionHeaders.length > 0) {
        accordionHeaders[0].parentElement.classList.add('active');
    }

    accordionHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const item = header.parentElement;
            const isActive = item.classList.contains('active');
            
            // Close all accordion items
            document.querySelectorAll('.accordion-item').forEach(accItem => {
                accItem.classList.remove('active');
            });

            // Open clicked item if it wasn't active
            if (!isActive) {
                item.classList.add('active');
            }
        });
    });

    // ==========================================
    // PACKING CHECKLIST
    // ==========================================
    const checklistContainer = document.getElementById('checklistContainer');
    const newChecklistItemInput = document.getElementById('newChecklistItem');
    const addChecklistBtn = document.getElementById('addChecklistBtn');
    const resetChecklistBtn = document.getElementById('resetChecklistBtn');

    const defaultChecklist = [
        { id: 1, text: 'Đồ bơi & kính bơi', checked: false },
        { id: 2, text: 'Kem chống nắng SPF 50+', checked: false },
        { id: 3, text: 'Dép đi biển & Kính râm', checked: false },
        { id: 4, text: 'Giấy tờ tùy thân & tiền mặt', checked: false },
        { id: 5, text: 'Túi chống nước điện thoại', checked: false },
        { id: 6, text: 'Sạc dự phòng & cáp sạc', checked: false },
        { id: 7, text: 'Thuốc say xe & thuốc cảm', checked: false }
    ];

    let checklist = [];

    // Load checklist
    function loadChecklist() {
        const savedList = localStorage.getItem('beach_checklist');
        if (savedList) {
            checklist = JSON.parse(savedList);
        } else {
            checklist = [...defaultChecklist];
            saveChecklist();
        }
        renderChecklist();
    }

    // Save checklist
    function saveChecklist() {
        localStorage.setItem('beach_checklist', JSON.stringify(checklist));
    }

    // Render list elements
    function renderChecklist() {
        checklistContainer.innerHTML = '';
        checklist.forEach(item => {
            const li = document.createElement('li');
            li.className = `checklist-item ${item.checked ? 'checked' : ''}`;
            li.setAttribute('data-id', item.id);

            li.innerHTML = `
                <div class="checklist-checkbox"></div>
                <span class="checklist-text">${item.text}</span>
                <button class="checklist-delete" title="Xóa">×</button>
            `;

            // Toggle check status
            li.querySelector('.checklist-checkbox').addEventListener('click', () => {
                item.checked = !item.checked;
                li.classList.toggle('checked');
                saveChecklist();
            });

            // Delete item
            li.querySelector('.checklist-delete').addEventListener('click', (e) => {
                e.stopPropagation();
                checklist = checklist.filter(i => i.id !== item.id);
                saveChecklist();
                renderChecklist();
            });

            checklistContainer.appendChild(li);
        });
    }

    // Add new item
    function addNewItem() {
        const text = newChecklistItemInput.value.trim();
        if (text) {
            const newItem = {
                id: Date.now(),
                text: text,
                checked: false
            };
            checklist.push(newItem);
            saveChecklist();
            renderChecklist();
            newChecklistItemInput.value = '';
        }
    }

    addChecklistBtn.addEventListener('click', addNewItem);
    newChecklistItemInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addNewItem();
    });

    // Reset checklist
    resetChecklistBtn.addEventListener('click', () => {
        if (confirm('Bạn có chắc chắn muốn khôi phục danh sách chuẩn bị mặc định?')) {
            checklist = [...defaultChecklist];
            saveChecklist();
            renderChecklist();
        }
    });

    loadChecklist();

    // ==========================================
    // TRIP SIMULATION & TIME TRACKING
    // ==========================================
    const simTimeSlider = document.getElementById('simTimeSlider');
    const simTimeLabel = document.getElementById('simTimeLabel');
    const resetSimBtn = document.getElementById('resetSimBtn');
    const simulatorBadge = document.getElementById('simulatorBadge');
    const simulatorStatus = document.getElementById('simulatorStatus');

    let isSimulating = false;
    let simulatedMinutes = 480; // 08:00 default
    
    // Parse time string "HH:MM" or "~HH:MM" to total minutes
    function parseTimeToMinutes(timeStr) {
        if (!timeStr) return null;
        let cleanStr = timeStr.replace('~', '').trim();
        const parts = cleanStr.split(':');
        if (parts.length < 2) return null;
        return parseInt(parts[0]) * 60 + parseInt(parts[1]);
    }

    // Format minutes to "HH:MM"
    function formatMinutesToTime(minutes) {
        const h = Math.floor(minutes / 60).toString().padStart(2, '0');
        const m = (minutes % 60).toString().padStart(2, '0');
        return `${h}:${m}`;
    }

    // Sync slider with simulated time label
    function updateSimDisplay() {
        simTimeLabel.textContent = formatMinutesToTime(simulatedMinutes);
        if (isSimulating) {
            simulatorBadge.classList.add('sim-active');
            simulatorStatus.textContent = 'Mô phỏng: Đang chạy';
        } else {
            simulatorBadge.classList.remove('sim-active');
            simulatorStatus.textContent = 'Chế độ thực tế';
        }
    }

    // Update the timeline classes based on current time
    function updateTimelineState() {
        let currentMinutes;
        let currentDayMatch = false;

        if (isSimulating) {
            currentMinutes = simulatedMinutes;
            currentDayMatch = true; // In simulation mode, assume we simulate the selected day
        } else {
            // Real-time checks
            const now = new Date();
            const date = now.getDate();
            const month = now.getMonth() + 1; // 0-indexed
            const year = now.getFullYear();
            
            // Check if actual date falls within trip dates (24/7/2026 to 26/7/2026)
            // Note: Trip is 24, 25, 26 of July 2026.
            const isTripYear = year === 2026;
            const isJuly = month === 7;
            
            if (isTripYear && isJuly && (date === 24 || date === 25 || date === 26)) {
                // Determine day number
                const actualDay = date - 23; // 24 -> 1, 25 -> 2, 26 -> 3
                
                // If the selected tab matches the actual day, we highlight
                if (activeDay === actualDay) {
                    currentDayMatch = true;
                }
                currentMinutes = now.getHours() * 60 + now.getMinutes();
            } else {
                // If real-time is not on the trip, clear highlights
                currentMinutes = null;
            }
        }

        const activeTimelineContainer = document.getElementById(`day-${activeDay}-timeline`);
        const timelineItems = activeTimelineContainer.querySelectorAll('.timeline-item');

        timelineItems.forEach((item, index) => {
            // Remove previous active classes
            item.classList.remove('time-active', 'time-past');
            
            if (currentMinutes === null || !currentDayMatch) {
                return; // Nothing to highlight
            }

            const startStr = item.getAttribute('data-start');
            const endStr = item.getAttribute('data-end');

            const startMinutes = parseTimeToMinutes(startStr);
            let endMinutes = parseTimeToMinutes(endStr);

            if (startMinutes !== null) {
                // If there's no end time defined (e.g., the last item or single mốc), 
                // we set the end time to either the next item's start time, or 23:59 if it's the last item.
                if (endMinutes === null) {
                    if (index < timelineItems.length - 1) {
                        const nextStartStr = timelineItems[index + 1].getAttribute('data-start');
                        endMinutes = parseTimeToMinutes(nextStartStr) || (startMinutes + 60);
                    } else {
                        endMinutes = 24 * 60; // Till midnight
                    }
                }

                if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
                    item.classList.add('time-active');
                } else if (currentMinutes >= endMinutes) {
                    item.classList.add('time-past');
                }
            }
        });
    }

    // Event listener for time slider
    simTimeSlider.addEventListener('input', (e) => {
        isSimulating = true;
        simulatedMinutes = parseInt(e.target.value);
        updateSimDisplay();
        updateTimelineState();
    });

    // Reset simulation to real time
    resetSimBtn.addEventListener('click', () => {
        isSimulating = false;
        
        // Sync slider to current time
        const now = new Date();
        const currentMins = now.getHours() * 60 + now.getMinutes();
        simTimeSlider.value = currentMins;
        simulatedMinutes = currentMins;

        // Check if we are currently on the trip dates, otherwise auto-select Day 1
        const date = now.getDate();
        const month = now.getMonth() + 1;
        const year = now.getFullYear();

        if (year === 2026 && month === 7 && (date === 24 || date === 25 || date === 26)) {
            const actualDay = date - 23;
            // Switch to actual day tab
            const targetTab = document.querySelector(`.tab-btn[data-day="${actualDay}"]`);
            if (targetTab) targetTab.click();
        } else {
            // Default to Day 1
            const targetTab = document.querySelector('.tab-btn[data-day="1"]');
            if (targetTab) targetTab.click();
        }

        updateSimDisplay();
        updateTimelineState();
    });

    // Initialize clock syncing in real-time
    function initRealtimeClock() {
        const now = new Date();
        // If not simulating, sync slider & update
        if (!isSimulating) {
            const currentMins = now.getHours() * 60 + now.getMinutes();
            simTimeSlider.value = currentMins;
            simulatedMinutes = currentMins;
            updateSimDisplay();
            updateTimelineState();
        }
    }

    // Check time every 30 seconds
    setInterval(initRealtimeClock, 30000);
    
    // Initial run
    const now = new Date();
    simTimeSlider.value = now.getHours() * 60 + now.getMinutes();
    simulatedMinutes = now.getHours() * 60 + now.getMinutes();
    updateSimDisplay();
    updateTimelineState();
});
