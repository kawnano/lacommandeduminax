/** Les lampes : `lP` place et portée, `lC` couleur, `lD` direction et cosinus du faisceau (-2 : partout). */
export const LAMPES_MAX = 8;
export const LAMPES = `uniform vec4 lP[${LAMPES_MAX}],lD[${LAMPES_MAX}];uniform vec3 lC[${LAMPES_MAX}];uniform int lN;
vec3 lampes(vec3 W,vec3 n){vec3 s=vec3(0);for(int i=0;i<lN;i++){vec3 d=lP[i].xyz-W;float l=length(d);d/=l;float a=clamp(1.-l/lP[i].w,0.,1.);a*=a;if(lD[i].w>-1.5)a*=smoothstep(lD[i].w-.05,lD[i].w+.06,dot(-d,lD[i].xyz));s+=lC[i]*a*(max(dot(n,d),0.)*.85+.15);}return s;}`;
