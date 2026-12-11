export function toUser(u){
 return {id:u._id,name:u.name,email:u.email,phone:u.phone??null,role:u.role,
  ...(u.role==='kitchen'?{kitchenId:u.kitchenId}:{}),createdAt:u.createdAt};
}
