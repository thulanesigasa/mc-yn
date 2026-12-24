// Geometry-only helpers: center the actual painted glyph, not font metrics,
// and fit an origin-centered rotated box inside a perspective viewport.
export function centerGlyphPixels(points){
    if(!points.length)return [{x:0,y:0}];
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(const {x,y} of points){
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);
        minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    }
    const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
    return points.map(({x,y})=>({x:x-cx,y:y-cy}));
}

export function centerPointCloud(positions){
    if(!positions.length)return [0,0,0];
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<positions.length;i+=3){
        for(let j=0;j<3;j++){
            min[j]=Math.min(min[j],positions[i+j]);
            max[j]=Math.max(max[j],positions[i+j]);
        }
    }
    const center=min.map((n,i)=>(n+max[i])/2);
    for(let i=0;i<positions.length;i+=3){
        for(let j=0;j<3;j++)positions[i+j]-=center[j];
    }
    return max.map((n,i)=>(n-min[i])/2);
}

// Preserve the existing front-facing size. Only widen the frame for narrow
// viewports or a rotated base word that needs room; intentional fist/hand
// expansion remains visible as movement radiating out from the same center.
export function baseCameraDistance(aspect){
    return Math.max(30,44/Math.max(aspect,.01));
}

export function minimumCameraDistance(viewCorners,aspect,fov,margin=.88,zoom=1){
    const tanY=Math.tan(fov*Math.PI/360)*margin;
    const tanX=tanY*Math.max(aspect,.01);
    let distance=baseCameraDistance(aspect)/Math.max(.01,Number.isFinite(zoom)?zoom:1);
    for(const {x,y,z} of viewCorners){
        distance=Math.max(distance,z+Math.abs(x)/tanX,z+Math.abs(y)/tanY);
    }
    return distance;
}
