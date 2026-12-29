// Export public discussions to GitHub. OVH independently pulls the snapshot branch.
const repository = 'Andrew-Chen-Wang/blog';
async function graphql(query,variables){
 const response=await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:`Bearer ${process.env.GITHUB_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(30000)});
 const result=await response.json();if(!response.ok||result.errors)throw Error('GitHub could not read the complete discussion snapshot');return result.data;
}
const info='pageInfo{hasNextPage endCursor}',fields='id body url createdAt updatedAt author{login avatarUrl}';
const discussions=[];let cursor=null;
do{
 const {repository:repo}=await graphql(`query($cursor:String){repository(owner:"Andrew-Chen-Wang",name:"blog"){discussions(first:50,after:$cursor){nodes{id number title body url} ${info}}}}`,{cursor});
 for(const discussion of repo.discussions.nodes){
  const comments=[];let after=null;
  do{
   const {node}=await graphql(`query($id:ID!,$after:String){node(id:$id){... on Discussion{comments(first:100,after:$after){nodes{${fields}} ${info}}}}}`,{id:discussion.id,after});
   for(const comment of node.comments.nodes){
    comments.push({...comment,parentId:null});let replyAfter=null;
    do{
     const {node}=await graphql(`query($id:ID!,$after:String){node(id:$id){... on DiscussionComment{replies(first:100,after:$after){nodes{${fields}} ${info}}}}}`,{id:comment.id,after:replyAfter});
     comments.push(...node.replies.nodes.map(r=>({...r,parentId:comment.id})));replyAfter=node.replies.pageInfo.hasNextPage?node.replies.pageInfo.endCursor:null;
    }while(replyAfter);
   }
   after=node.comments.pageInfo.hasNextPage?node.comments.pageInfo.endCursor:null;
  }while(after);
  discussions.push({...discussion,comments});
 }
 cursor=repo.discussions.pageInfo.hasNextPage?repo.discussions.pageInfo.endCursor:null;
}while(cursor);
const payload={repository,discussions,exportedAt:new Date().toISOString()};
const {writeFile}=await import('node:fs/promises');
await writeFile(process.env.DISCUSSIONS_OUTPUT??'discussions.json',JSON.stringify(payload,null,2)+'\n');
console.log(JSON.stringify({discussions:discussions.length,comments:discussions.reduce((sum,d)=>sum+d.comments.length,0)}));
