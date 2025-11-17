/**
 * 權限管理功能
 *
 * 技術：原生 JavaScript + Fetch API
 * 用途：權限的授予、撤銷、查詢
 */

/**
 * 載入權限資料
 */
async function loadPermissionsData() {
    try {
        const tbody = document.querySelector('#permissionsTable tbody');
        showLoading(tbody);

        const response = await PermissionAPI.getAll();
        const permissions = response.data;

        if (permissions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">暫無權限資料</td></tr>';
            return;
        }

        tbody.innerHTML = permissions.map(perm => `
            <tr>
                <td>${perm.full_name}</td>
                <td>${perm.card_number}</td>
                <td>${perm.access_point_name} (${perm.location || '-'})</td>
                <td>
                    ${formatDate(perm.valid_from)} ~ ${formatDate(perm.valid_until)}
                </td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="revokePermission(${perm.id}, '${perm.full_name}', '${perm.access_point_name}')">撤銷</button>
                </td>
            </tr>
        `).join('');

    } catch (error) {
        console.error('載入權限資料失敗:', error);
        showError('載入權限資料失敗');
    }
}

/**
 * 撤銷權限
 * @param {number} id - 權限 ID
 * @param {string} personName - 人員姓名
 * @param {string} accessPointName - 門禁點名稱
 */
async function revokePermission(id, personName, accessPointName) {
    if (!confirm(`確定要撤銷「${personName}」對「${accessPointName}」的訪問權限嗎？`)) {
        return;
    }

    try {
        await PermissionAPI.revoke(id);
        showSuccess('權限已撤銷');
        loadPermissionsData();
    } catch (error) {
        showError('撤銷權限失敗：' + error.message);
    }
}

// 綁定授予權限按鈕
document.addEventListener('DOMContentLoaded', () => {
    const addBtn = document.getElementById('addPermissionBtn');
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            showSuccess('授予權限功能開發中...');
        });
    }
});
