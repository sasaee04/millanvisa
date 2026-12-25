/**
 * MillanVisa Global Interactive Engine
 * Version: 1.0.0 - Production Grade
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // 1. Dark & Light Mode Controller
    const initTheme = () => {
        const savedTheme = localStorage.getItem('millan_theme') || 'light';
        if (savedTheme === 'dark') {
            document.documentElement.classList.add('dark');
        }
    };

    window.toggleTheme = () => {
        if (document.documentElement.classList.contains('dark')) {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('millan_theme', 'light');
            showToast('حالت روشن فعال شد', 'info');
        } else {
            document.documentElement.classList.add('dark');
            localStorage.setItem('millan_theme', 'dark');
            showToast('حالت تاریک فعال شد', 'success');
        }
    };

    initTheme();

    // 2. Toast Notification System
    window.showToast = (message, type = 'success') => {
        let container = document.getElementById('millan-toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'millan-toast-container';
            container.className = 'fixed bottom-5 left-5 z-50 flex flex-col gap-2';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        const bgColor = type === 'success' ? 'bg-emerald-600' : type === 'error' ? 'bg-rose-600' : 'bg-indigo-600';
        
        toast.className = `${bgColor} text-white px-6 py-3 rounded-2xl shadow-xl text-xs font-medium transform translate-y-5 opacity-0 transition-all duration-300 flex items-center gap-3`;
        toast.innerHTML = `<span>${type === 'success' ? '✓' : 'ℹ'}</span> <span>${message}</span>`;
        
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.remove('translate-y-5', 'opacity-0');
        }, 10);

        setTimeout(() => {
            toast.classList.add('translate-y-5', 'opacity-0');
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    };

    // 3. Mobile Sidebar Toggle
    window.toggleSidebar = () => {
        const sidebar = document.querySelector('aside');
        if (sidebar) {
            sidebar.classList.toggle('hidden');
            sidebar.classList.toggle('fixed');
            sidebar.classList.toggle('inset-y-0');
            sidebar.classList.toggle('right-0');
            sidebar.classList.toggle('z-50');
            sidebar.classList.toggle('shadow-2xl');
        }
    };

    // 4. Form Submission Mock Interactivity
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const submitBtn = form.querySelector('button[type="submit"]');
            if (submitBtn) {
                const originalText = submitBtn.innerHTML;
                submitBtn.disabled = true;
                submitBtn.innerHTML = 'در حال پردازش...';
                
                setTimeout(() => {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalText;
                    showToast('عملیات با موفقیت انجام شد!', 'success');
                }, 1200);
            }
        });
    });

    console.log('MillanVisa Master Engine Loaded Successfully 🚀');
});
