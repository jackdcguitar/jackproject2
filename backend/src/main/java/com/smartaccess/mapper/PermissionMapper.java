package com.smartaccess.mapper;

import com.smartaccess.model.mysql.Permission;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * MyBatis Mapper - permissions 表
 */
@Mapper
public interface PermissionMapper {

    /**
     * 根據 ID 查詢權限
     */
    Permission selectById(@Param("id") Long id);

    /**
     * 根據角色 ID 查詢權限列表
     */
    List<Permission> selectByRoleId(@Param("roleId") Long roleId);

    /**
     * 根據用戶 ID 查詢所有權限
     */
    List<Permission> selectByUserId(@Param("userId") Long userId);

    /**
     * 查詢所有權限
     */
    List<Permission> selectAll();

    /**
     * 插入權限
     */
    int insert(Permission permission);

    /**
     * 更新權限
     */
    int updateById(Permission permission);

    /**
     * 刪除權限
     */
    int deleteById(@Param("id") Long id);
}
