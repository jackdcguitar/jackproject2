package com.smartaccess.mapper;

import com.smartaccess.model.mysql.Role;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * MyBatis Mapper - roles 表
 */
@Mapper
public interface RoleMapper {

    /**
     * 根據 ID 查詢角色
     */
    Role selectById(@Param("id") Long id);

    /**
     * 根據角色名查詢
     */
    Role selectByRoleName(@Param("roleName") String roleName);

    /**
     * 根據用戶 ID 查詢角色列表
     */
    List<Role> selectByUserId(@Param("userId") Long userId);

    /**
     * 查詢所有角色
     */
    List<Role> selectAll();

    /**
     * 插入角色
     */
    int insert(Role role);

    /**
     * 更新角色
     */
    int updateById(Role role);

    /**
     * 刪除角色
     */
    int deleteById(@Param("id") Long id);
}
