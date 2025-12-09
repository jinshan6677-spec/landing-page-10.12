/**
 * 广告追踪代码管理 - 管理界面逻辑
 * 支持插件化架构的追踪器管理
 */

class TrackingAdmin {
    constructor() {
        this.trackers = [];
        this.globalEnabled = true;
        this.modal = null;
        this.currentEditId = null;
        
        // 防抖和缓存相关
        this.loadConfigsDebounceTimer = null;
        this.lastLoadTime = 0;
        this.loadCacheTimeout = 5000; // 5秒缓存
        this.isLoading = false;
        
        this.init();
    }

    /**
     * 初始化管理界面
     */
    async init() {
        try {
            // 初始化Bootstrap模态框
            const modalElement = document.getElementById('tracker-modal');
            if (modalElement && typeof bootstrap !== 'undefined') {
                this.modal = new bootstrap.Modal(modalElement);
            } else {
                console.warn('Bootstrap模态框元素或Bootstrap库不可用');
            }
            
            // 绑定事件监听器
            this.bindEvents();
            
            // 检查登录状态，只有在已登录时才加载配置
            const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
            const accessToken = localStorage.getItem('accessToken');
            
            if (isLoggedIn && accessToken) {
                // 加载现有配置
                await this.loadTrackingConfigs();
                
                // 更新状态显示
                this.updateStatusDisplay();
                
                console.log('追踪管理界面初始化完成');
            } else {
                console.log('用户未登录，跳过追踪配置加载');
            }
        } catch (error) {
            console.error('追踪管理界面初始化失败:', error);
            this.showNotification('初始化失败: ' + error.message, 'error');
        }
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 安全获取元素并绑定事件的辅助函数
        const safeAddEventListener = (elementId, event, handler) => {
            const element = document.getElementById(elementId);
            if (element) {
                element.addEventListener(event, handler);
            } else {
                console.warn(`元素 ${elementId} 不存在，跳过事件绑定`);
            }
        };



        // 刷新配置
        safeAddEventListener('refresh-tracking-btn', 'click', () => {
            this.loadTrackingConfigs(true); // 强制刷新
        });

        // 添加追踪器
        safeAddEventListener('add-tracker-btn', 'click', () => {
            this.showTrackerModal();
        });

        // 批量操作
        safeAddEventListener('batch-enable-btn', 'click', () => {
            this.batchOperation('enable');
        });

        safeAddEventListener('batch-disable-btn', 'click', () => {
            this.batchOperation('disable');
        });

        // 保存追踪器
        safeAddEventListener('save-tracker-btn', 'click', () => {
            this.saveTracker();
        });

        // 追踪器类型变化
        safeAddEventListener('tracker-type', 'change', (e) => {
            this.onTrackerTypeChange(e.target.value);
        });
    }

    /**
     * 手动初始化追踪配置（用于登录后调用）
     */
    async initAfterLogin() {
        try {
            console.log('登录后初始化追踪配置');
            await this.loadTrackingConfigs();
            this.updateStatusDisplay();
        } catch (error) {
            console.error('登录后初始化追踪配置失败:', error);
        }
    }

    /**
     * 加载追踪配置（带防抖和缓存）
     */
    async loadTrackingConfigs(force = false) {
        // 清除之前的防抖定时器
        if (this.loadConfigsDebounceTimer) {
            clearTimeout(this.loadConfigsDebounceTimer);
        }

        // 防抖：延迟执行
        return new Promise((resolve) => {
            this.loadConfigsDebounceTimer = setTimeout(async () => {
                try {
                    const now = Date.now();
                    
                    // 缓存检查：如果不是强制刷新且在缓存时间内，跳过请求
                    if (!force && this.isLoading) {
                        console.log('正在加载中，跳过重复请求');
                        resolve();
                        return;
                    }
                    
                    if (!force && (now - this.lastLoadTime) < this.loadCacheTimeout) {
                        console.log('使用缓存数据，跳过API请求');
                        resolve();
                        return;
                    }

                    this.isLoading = true;
                    
                    const response = await fetch('/api/tracking', {
                        headers: {
                            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
                        }
                    });

                    if (!response.ok) {
                        if (response.status === 401) {
                            // 清除token和登录状态，但不重新加载页面避免循环
                            localStorage.removeItem('accessToken');
                            localStorage.removeItem('adminLoggedIn');
                            console.log('认证失败，请重新登录');
                            // 显示登录页面而不是重新加载整个页面
                            const loginPage = document.getElementById('login-page');
                            const adminPage = document.getElementById('admin-page');
                            if (loginPage && adminPage) {
                                loginPage.style.display = 'block';
                                adminPage.style.display = 'none';
                            }
                            return;
                        }
                        if (response.status === 429) {
                            throw new Error('请求过于频繁，请稍后再试');
                        }
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }

                    const result = await response.json();
                    
                    if (result.success) {
                        this.trackers = result.data || [];
                        this.lastLoadTime = now;
                        this.renderTrackerCards();
                        this.updateStatusDisplay();
                        this.showNotification('配置加载成功', 'success');
                    } else {
                        throw new Error(result.message || '加载配置失败');
                    }
                    
                    console.log('追踪配置加载成功');
                } catch (error) {
                    console.error('加载追踪配置失败:', error);
                    this.showNotification('加载配置失败: ' + error.message, 'error');
                    this.trackers = [];
                    this.renderTrackerCards();
                } finally {
                    this.isLoading = false;
                    resolve();
                }
            }, 300); // 300ms防抖延迟
        });
    }

    /**
     * 渲染追踪器卡片
     */
    renderTrackerCards() {
        const container = document.getElementById('tracking-configs-container');
        
        if (this.trackers.length === 0) {
            container.innerHTML = `
                <div class="card">
                    <div class="card-body text-center py-5">
                        <i class="fas fa-plus-circle fa-3x text-muted mb-3"></i>
                        <h5 class="text-muted">暂无追踪器配置</h5>
                        <p class="text-muted">点击"添加追踪器"按钮开始配置您的第一个追踪器</p>
                        <button class="btn btn-primary" onclick="trackingAdmin.showTrackerModal()">
                            <i class="fas fa-plus"></i> 添加追踪器
                        </button>
                    </div>
                </div>
            `;
            return;
        }

        const cardsHtml = this.trackers.map(tracker => this.createTrackerCard(tracker)).join('');
        container.innerHTML = cardsHtml;
    }

    /**
     * 创建追踪器卡片HTML
     */
    createTrackerCard(tracker) {
        const typeLabels = {
            'meta_pixel': 'Meta Pixel',
            'google_analytics': 'Google Analytics',
            'custom': '自定义代码'
        };

        const typeIcons = {
            'meta_pixel': 'fab fa-facebook',
            'google_analytics': 'fab fa-google',
            'custom': 'fas fa-code'
        };

        const statusBadge = tracker.enabled 
            ? '<span class="badge bg-success">已启用</span>'
            : '<span class="badge bg-secondary">已禁用</span>';

        const eventsHtml = Object.entries(tracker.events || {})
            .filter(([key, value]) => value)
            .map(([key]) => `<span class="badge bg-info me-1">${key}</span>`)
            .join('');

        return `
            <div class="card mb-3" data-tracker-id="${tracker.id}">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <div>
                        <i class="${typeIcons[tracker.type] || 'fas fa-cog'}"></i>
                        <strong>${typeLabels[tracker.type] || tracker.type}</strong>
                        ${statusBadge}
                    </div>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="trackingAdmin.editTracker('${tracker.id}')">
                            <i class="fas fa-edit"></i> 编辑
                        </button>
                        <button class="btn btn-outline-${tracker.enabled ? 'warning' : 'success'}" 
                                onclick="trackingAdmin.toggleTracker('${tracker.id}')">
                            <i class="fas fa-${tracker.enabled ? 'pause' : 'play'}"></i>
                            ${tracker.enabled ? '禁用' : '启用'}
                        </button>
                        <button class="btn btn-outline-danger" onclick="trackingAdmin.deleteTracker('${tracker.id}')">
                            <i class="fas fa-trash"></i> 删除
                        </button>
                    </div>
                </div>
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-6">
                            <h6>配置信息</h6>
                            ${tracker.code_id ? `<p><strong>ID:</strong> <code>${tracker.code_id}</code></p>` : ''}
                            ${tracker.custom_code ? `<p><strong>自定义代码:</strong> <small class="text-muted">已配置</small></p>` : ''}
                            <p><strong>创建时间:</strong> ${new Date(tracker.created_at).toLocaleString()}</p>
                        </div>
                        <div class="col-md-6">
                            <h6>事件配置</h6>
                            <div class="mb-2">
                                ${eventsHtml || '<span class="text-muted">未配置事件</span>'}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 显示追踪器模态框
     */
    showTrackerModal(trackerId = null) {
        this.currentEditId = trackerId;
        const isEdit = !!trackerId;
        
        // 安全设置元素值的辅助函数
        const safeSetElement = (elementId, action, value = null) => {
            const element = document.getElementById(elementId);
            if (element) {
                if (action === 'textContent') {
                    element.textContent = value;
                } else if (action === 'value') {
                    element.value = value;
                } else if (action === 'checked') {
                    element.checked = value;
                } else if (action === 'reset' && element.reset) {
                    element.reset();
                }
            } else {
                console.warn(`元素 ${elementId} 不存在，跳过设置`);
            }
        };
        
        // 设置模态框标题
        safeSetElement('tracker-modal-title', 'textContent', isEdit ? '编辑追踪器' : '添加追踪器');
        
        // 重置表单
        safeSetElement('tracker-form', 'reset');
        safeSetElement('tracker-id', 'value', trackerId || '');
        
        if (isEdit) {
            // 填充编辑数据
            const numericId = parseInt(trackerId);
            const tracker = this.trackers.find(t => t.id === numericId);
            if (tracker) {
                this.fillTrackerForm(tracker);
            } else {
                console.error('编辑时找不到追踪器:', { trackerId, numericId, availableTrackers: this.trackers.map(t => t.id) });
            }
        } else {
            // 设置默认值
            safeSetElement('tracker-enabled', 'checked', true);
            safeSetElement('event-pageview', 'checked', true);
            safeSetElement('event-interaction', 'checked', true);
            safeSetElement('event-conversion', 'checked', true);
        }
        
        if (this.modal) {
            this.modal.show();
        } else {
            console.warn('模态框未初始化，无法显示');
        }
    }

    /**
     * 填充追踪器表单
     */
    fillTrackerForm(tracker) {
        // 安全设置元素值的辅助函数
        const safeSetElement = (elementId, action, value) => {
            const element = document.getElementById(elementId);
            if (element) {
                if (action === 'value') {
                    element.value = value;
                } else if (action === 'checked') {
                    element.checked = value;
                }
            } else {
                console.warn(`元素 ${elementId} 不存在，跳过设置`);
            }
        };

        safeSetElement('tracker-type', 'value', tracker.type);
        safeSetElement('tracker-code-id', 'value', tracker.code_id || '');
        safeSetElement('tracker-custom-code', 'value', tracker.custom_code || '');
        safeSetElement('tracker-enabled', 'checked', tracker.enabled);
        
        // 填充事件配置
        const events = tracker.events || {};
        safeSetElement('event-pageview', 'checked', events.pageview || false);
        safeSetElement('event-interaction', 'checked', events.interaction || false);
        safeSetElement('event-conversion', 'checked', events.conversion || false);
        safeSetElement('event-custom', 'checked', events.custom || false);
        
        // 触发类型变化事件
        this.onTrackerTypeChange(tracker.type);
    }

    /**
     * 追踪器类型变化处理
     */
    onTrackerTypeChange(type) {
        const codeIdGroup = document.getElementById('code-id-group');
        const customCodeGroup = document.getElementById('custom-code-group');
        const codeIdInput = document.getElementById('tracker-code-id');
        const codeIdHelp = document.getElementById('code-id-help');
        
        // 检查元素是否存在
        if (!codeIdGroup || !customCodeGroup || !codeIdInput || !codeIdHelp) {
            console.warn('追踪器类型变化处理：部分DOM元素不存在');
            return;
        }
        
        if (type === 'custom') {
            codeIdGroup.style.display = 'none';
            customCodeGroup.style.display = 'block';
            codeIdInput.required = false;
        } else {
            codeIdGroup.style.display = 'block';
            customCodeGroup.style.display = 'none';
            codeIdInput.required = true;
            
            // 设置不同类型的帮助文本
            switch (type) {
                case 'meta_pixel':
                    codeIdHelp.textContent = '请输入Meta Pixel ID，格式如：123456789012345';
                    codeIdInput.placeholder = '123456789012345';
                    break;
                case 'google_analytics':
                    codeIdHelp.textContent = '请输入Google Analytics测量ID，格式如：G-XXXXXXXXXX';
                    codeIdInput.placeholder = 'G-XXXXXXXXXX';
                    break;
                default:
                    codeIdHelp.textContent = '请输入有效的追踪器ID';
                    codeIdInput.placeholder = '输入追踪器ID';
            }
        }
    }

    /**
     * 保存追踪器
     */
    async saveTracker() {
        try {
            const formElement = document.getElementById('tracker-form');
            if (!formElement) {
                throw new Error('表单元素不存在');
            }
            
            const formData = new FormData(formElement);
            const data = {
                type: formData.get('type'),
                code_id: formData.get('code_id'),
                custom_code: formData.get('custom_code'),
                enabled: formData.get('enabled') === 'on',
                events: {
                    pageview: formData.get('events.pageview') === 'on',
                    interaction: formData.get('events.interaction') === 'on',
                    conversion: formData.get('events.conversion') === 'on',
                    custom: formData.get('events.custom') === 'on'
                }
            };

            // 验证数据
            if (!data.type) {
                throw new Error('请选择追踪器类型');
            }

            if (data.type !== 'custom' && !data.code_id) {
                throw new Error('请输入追踪器ID');
            }

            if (data.type === 'custom' && !data.custom_code) {
                throw new Error('请输入自定义代码');
            }

            const isEdit = !!this.currentEditId;
            const url = isEdit ? `/api/tracking/${this.currentEditId}` : '/api/tracking';
            const method = isEdit ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
                },
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();
            
            if (result.success) {
                this.modal.hide();
                await this.loadTrackingConfigs();
                this.showNotification(isEdit ? '追踪器更新成功' : '追踪器添加成功', 'success');
            } else {
                throw new Error(result.message || '保存失败');
            }
        } catch (error) {
            console.error('保存追踪器失败:', error);
            this.showNotification('保存失败: ' + error.message, 'error');
        }
    }

    /**
     * 编辑追踪器
     */
    editTracker(trackerId) {
        this.showTrackerModal(trackerId);
    }

    /**
     * 切换追踪器状态
     */
    async toggleTracker(trackerId) {
        try {
            // 确保ID类型匹配（数据库ID是数字，前端传递的可能是字符串）
            const numericId = parseInt(trackerId);
            const tracker = this.trackers.find(t => t.id === numericId);
            if (!tracker) {
                console.error('追踪器查找失败:', { trackerId, numericId, availableTrackers: this.trackers.map(t => t.id) });
                throw new Error('追踪器不存在');
            }

            const response = await fetch(`/api/tracking/${trackerId}/toggle`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();
            
            if (result.success) {
                await this.loadTrackingConfigs();
                this.showNotification(`追踪器已${tracker.enabled ? '禁用' : '启用'}`, 'success');
            } else {
                throw new Error(result.message || '操作失败');
            }
        } catch (error) {
            console.error('切换追踪器状态失败:', error);
            this.showNotification('操作失败: ' + error.message, 'error');
        }
    }

    /**
     * 删除追踪器
     */
    async deleteTracker(trackerId) {
        if (!confirm('确定要删除这个追踪器吗？此操作不可撤销。')) {
            return;
        }

        try {
            const response = await fetch(`/api/tracking/${trackerId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();
            
            if (result.success) {
                await this.loadTrackingConfigs();
                this.showNotification('追踪器删除成功', 'success');
            } else {
                throw new Error(result.message || '删除失败');
            }
        } catch (error) {
            console.error('删除追踪器失败:', error);
            this.showNotification('删除失败: ' + error.message, 'error');
        }
    }

    /**
     * 批量操作
     */
    async batchOperation(operation) {
        const action = operation === 'enable' ? '启用' : '禁用';
        
        if (!confirm(`确定要批量${action}所有追踪器吗？`)) {
            return;
        }

        try {
            const promises = this.trackers.map(tracker => {
                if ((operation === 'enable' && !tracker.enabled) || 
                    (operation === 'disable' && tracker.enabled)) {
                    return fetch(`/api/tracking/${tracker.id}`, {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
                        },
                        body: JSON.stringify({
                            ...tracker,
                            enabled: operation === 'enable'
                        })
                    });
                }
                return Promise.resolve();
            }).filter(Boolean);

            await Promise.all(promises);
            await this.loadTrackingConfigs();
            this.showNotification(`批量${action}完成`, 'success');
        } catch (error) {
            console.error(`批量${action}失败:`, error);
            this.showNotification(`批量${action}失败: ` + error.message, 'error');
        }
    }



    /**
     * 更新状态显示
     */
    updateStatusDisplay() {
        const totalTrackers = this.trackers.length;
        const enabledTrackers = this.trackers.filter(t => t.enabled).length;
        const disabledTrackers = totalTrackers - enabledTrackers;

        document.getElementById('total-trackers').textContent = totalTrackers;
        document.getElementById('enabled-trackers').textContent = enabledTrackers;
        document.getElementById('disabled-trackers').textContent = disabledTrackers;

        // 更新管理器状态
        const managerStatus = document.getElementById('manager-status');
        if (totalTrackers > 0 && enabledTrackers > 0) {
            managerStatus.textContent = '运行中';
            managerStatus.className = 'badge bg-success';
        } else if (totalTrackers > 0) {
            managerStatus.textContent = '已停止';
            managerStatus.className = 'badge bg-warning';
        } else {
            managerStatus.textContent = '未配置';
            managerStatus.className = 'badge bg-secondary';
        }

        // 更新最后更新时间
        document.getElementById('last-update').textContent = new Date().toLocaleTimeString();
    }

    /**
     * 显示通知
     */
    showNotification(message, type = 'info') {
        // 复用现有的通知函数
        if (typeof showNotification === 'function') {
            showNotification(message, type);
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    }
}

// 初始化追踪管理器
let trackingAdmin;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    trackingAdmin = new TrackingAdmin();
    // 导出供全局使用
    window.trackingAdmin = trackingAdmin;
});