import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getPublicProviderDetail } from '@/lib/data/queries';
import { getCurrentUserContext } from '@/lib/auth/session';

const idSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid provider identifier.' }, { status: 400 });
  }

  const viewer = await getCurrentUserContext();
  const detail = await getPublicProviderDetail(id, viewer.userId);

  if (!detail) {
    return NextResponse.json({ error: 'Provider profile not found.' }, { status: 404 });
  }

  // Only expose non-approved profiles to the owner or an admin
  const isOwner = viewer.userId && viewer.userId === detail.provider.user_id;
  const isAdmin = viewer.profile?.role === 'admin';
  if (
    (detail.provider.approval_status !== 'approved' || !detail.provider.is_published) &&
    !isOwner &&
    !isAdmin
  ) {
    return NextResponse.json({ error: 'Provider profile not found.' }, { status: 404 });
  }

  return NextResponse.json(detail, { status: 200 });
}
