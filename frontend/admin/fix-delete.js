/**
 * 修复删除功能问题
 * 确保删除后UI正确更新
 */

// 修复评论删除功能
function enhancedDeleteComment(commentId) {
    if (!commentId) {
        console.error('评论ID不能为空');
        showNotification('评论ID不能为空', 'error');
        return;
    }

    if (!confirm('确定要删除这条评论吗？此操作不可撤销。')) {
        return;
    }

    console.log('开始删除评论:', commentId);
    
    authenticatedFetch(`/api/admin/comment/${commentId}`, {
        method: 'DELETE'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            console.log('评论删除成功:', data.message);
            showNotification('评论删除成功', 'success');
            
            // 强制重新加载所有数据
            setTimeout(() => {
                // 重新加载页面内容（包括评论）
                loadContentData();
                // 重新加载统计数据
                loadStatsData();
                console.log('数据重新加载完成');
            }, 500);
            
        } else {
            throw new Error(data.error || data.message || '删除失败');
        }
    })
    .catch(error => {
        console.error('删除评论失败:', error);
        showNotification('删除失败: ' + error.message, 'error');
    });
}

// 修复追踪器删除功能
function enhancedDeleteTracker(trackerId) {
    if (!trackerId) {
        console.error('追踪器ID不能为空');
        showNotification('追踪器ID不能为空', 'error');
        return;
    }

    if (!confirm('确定要删除这个追踪器吗？此操作不可撤销。')) {
        return;
    }

    console.log('开始删除追踪器:', trackerId);
    
    fetch(`/api/tracking/${trackerId}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return response.json();
    })
    .then(result => {
        if (result.success) {
            console.log('追踪器删除成功:', result.message);
            showNotification('追踪器删除成功', 'success');
            
            // 重新加载追踪配置
            if (typeof trackingAdmin !== 'undefined' && trackingAdmin.loadTrackingConfigs) {
                setTimeout(() => {
                    trackingAdmin.loadTrackingConfigs(true);
                }, 500);
            }
        } else {
            throw new Error(result.message || '删除失败');
        }
    })
    .catch(error => {
        console.error('删除追踪器失败:', error);
        showNotification('删除失败: ' + error.message, 'error');
    });
}

// 强制重新加载统计数据
function loadStatsData() {
    const timestamp = new Date().getTime();
    authenticatedFetch(`/api/admin/stats?t=${timestamp}`, {
        cache: 'no-cache',
        headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // 更新统计数据显示
            const totalVisitsEl = document.getElementById('total-visits');
            const uniqueVisitsEl = document.getElementById('unique-visits');
            const buttonClicksEl = document.getElementById('button-clicks');
            const clickRateEl = document.getElementById('click-rate');
            
            if (totalVisitsEl) totalVisitsEl.textContent = data.totalVisits || 0;
            if (uniqueVisitsEl) uniqueVisitsEl.textContent = data.uniqueVisitors || 0;
            if (buttonClicksEl) buttonClicksEl.textContent = data.buttonClicks || 0;
            if (clickRateEl) clickRateEl.textContent = `${data.clickRate || 0}%`;
            
            console.log('统计数据更新成功');
        } else {
            console.error('获取统计数据失败:', data.error);
        }
    })
    .catch(error => {
        console.error('加载统计数据失败:', error);
    });
}

// 全局修复函数
function fixDeleteFunctions() {
    // 重写全局删除函数
    window.deleteComment = enhancedDeleteComment;
    
    // 如果追踪管理器存在，重写其删除方法
    if (typeof TrackingAdmin !== 'undefined') {
        // 保存原始的prototype方法
        const originalDeleteTracker = TrackingAdmin.prototype.deleteTracker;
        TrackingAdmin.prototype.deleteTracker = enhancedDeleteTracker;
        console.log('追踪器删除功能已修复');
    }
    
    console.log('删除功能修复完成');
}

// 页面加载完成后自动修复
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixDeleteFunctions);
} else {
    fixDeleteFunctions();
}

// 导出修复函数
window.fixDeleteFunctions = fixDeleteFunctions;
window.enhancedDeleteComment = enhancedDeleteComment;
window.enhancedDeleteTracker = enhancedDeleteTracker;
window.loadStatsData = loadStatsData;